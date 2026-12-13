const vertexSource = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    uv = position * vec2(.5, -.5) + .5;
    gl_Position = vec4(position, 0., 1.);
  }
`;

const fragmentSource = `
  precision mediump float;
  uniform sampler2D desert, olive;
  uniform vec4 treeRect;
  uniform float clock, gust;
  varying vec2 uv;

  void main() {
    vec3 background = texture2D(desert, uv).rgb;
    vec2 treeUV = (uv - treeRect.xy) / treeRect.zw;
    float canopy = 1. - smoothstep(.35, .85, treeUV.y);
    float outerBranch = smoothstep(.04, .5, abs(treeUV.x - .5));
    float breeze = sin(clock * 1.5 + treeUV.x * 6. + treeUV.y * 3.);
    float leaves = sin(clock * 5. + treeUV.x * 42. + treeUV.y * 30.);
    treeUV.x -= canopy * (breeze * (.004 + gust * .022) + leaves * (.001 + gust * .004));
    treeUV.y -= canopy * outerBranch * (breeze * (.005 + gust * .021) + leaves * gust * .005);
    vec4 leaf = texture2D(olive, treeUV);
    vec2 inside = step(vec2(0.), treeUV) * step(treeUV, vec2(1.));
    gl_FragColor = vec4(mix(background, leaf.rgb, leaf.a * inside.x * inside.y), 1.);
  }
`;

export function mountHeroWater(
  root: HTMLElement, frame: HTMLElement, canvas: HTMLCanvasElement,
  photo: HTMLImageElement, tree: HTMLImageElement,
) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  const shaders: WebGLShader[] = [];
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type)!;
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return; }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const treeRect = uniform('treeRect');
  const clock = uniform('clock');
  const gustUniform = uniform('gust');
  const textures = [photo, tree].map((image, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(index === 0 ? 'desert' : 'olive'), index);
    return texture;
  });

  const lookup = document.createElement('canvas');
  lookup.width = 120;
  lookup.height = 60;
  const mask = lookup.getContext('2d', { willReadFrequently: true });
  mask?.drawImage(tree, 0, 0, lookup.width, lookup.height);
  const alpha = mask?.getImageData(0, 0, lookup.width, lookup.height).data;
  let gust = 0;
  let overTree = false;
  let frameId = 0;
  let previous = 0;
  let lost = false;
  const start = performance.now();

  function resize() {
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(1_750_000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform4f(treeRect, tree.offsetLeft / width, tree.offsetTop / height, tree.offsetWidth / width, tree.offsetHeight / height);
  }
  function pointer(event: PointerEvent) {
    if (event.pointerType === 'touch' && event.buttons === 0) return;
    const treeBounds = tree.getBoundingClientRect();
    const treeX = Math.floor((event.clientX - treeBounds.left) / treeBounds.width * lookup.width);
    const treeY = Math.floor((event.clientY - treeBounds.top) / treeBounds.height * lookup.height);
    overTree = event.pointerType !== 'touch' && treeX >= 0 && treeY >= 0 && treeX < lookup.width && treeY < lookup.height &&
      (alpha?.[(treeY * lookup.width + treeX) * 4 + 3] ?? 255) > 85;
  }
  function draw(now: number) {
    frameId = 0;
    if (document.hidden || lost) { previous = 0; return; }
    const dt = Math.min((now - (previous || now - 16)) / 1000, .05);
    previous = now;
    gust += ((overTree ? 1 : 0) - gust) * (1 - Math.exp(-dt * 4));
    gl!.uniform1f(clock, (now - start) / 1000);
    gl!.uniform1f(gustUniform, gust);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    canvas.dataset.ready = 'true';
    frameId = requestAnimationFrame(draw);
  }
  function wake() { if (!frameId && !document.hidden && !lost) frameId = requestAnimationFrame(draw); }
  function leave() { overTree = false; }
  function contextLost() { lost = true; delete canvas.dataset.ready; }
  const observer = new ResizeObserver(resize);
  observer.observe(frame);
  root.addEventListener('pointermove', pointer, { passive: true });
  root.addEventListener('pointerdown', pointer, { passive: true });
  root.addEventListener('pointerleave', leave);
  canvas.addEventListener('webglcontextlost', contextLost);
  document.addEventListener('visibilitychange', wake);
  resize();
  wake();
  return () => {
    cancelAnimationFrame(frameId);
    delete canvas.dataset.ready;
    observer.disconnect();
    root.removeEventListener('pointermove', pointer);
    root.removeEventListener('pointerdown', pointer);
    root.removeEventListener('pointerleave', leave);
    canvas.removeEventListener('webglcontextlost', contextLost);
    document.removeEventListener('visibilitychange', wake);
    for (const texture of textures) gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
}
