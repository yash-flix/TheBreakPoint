import {
  Color,
  PlaneGeometry,
  MeshBasicMaterial,
  CanvasTexture,
  SRGBColorSpace,
  ShaderMaterial,
  Group,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import logoUrl from '../assets/logo.png';

// Axis, outer slice, quarter-turn direction. Play this scramble backwards to solve.
const turns = [
  [1, 1, -1],
  [0, -1, 1],
  [2, 1, -1],
  [0, 1, 1],
  [1, 1, 1],
  [2, 1, -1],
  [1, 1, 1],
  [0, -1, 1],
] as const;
const remaining = [8, 4, 1, 0];
const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];

export function createLoop(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext | null,
) {
  const renderer = context
    ? new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : null;
  const paper = renderer ? null : canvas.getContext('2d');
  const camera = new PerspectiveCamera(29, 16 / 15, 0.1, 30);
  camera.position.z = 11.6;
  const scene = new Scene();
  const root = new Group();
  scene.add(root);
  const palette = getComputedStyle(canvas.closest('.bp-content')!);
  const color = (name: string) =>
    new Color(palette.getPropertyValue(name).trim());
  const blue = color('--bp-blue'),
    white = color('--ivory'),
    core = color('--bp-bg');
  const colors = [blue, white, white, blue, white, blue];
  const geometry = new RoundedBoxGeometry(0.967, 0.967, 0.967, 4, 0.115);
  const cap = new RoundedBoxGeometry(0.902, 0.902, 0.19, 5, 0.094);
  const chassis = finish(core, true);
  const porcelain = finish(white, false);
  const cobalt = finish(blue, false);
  const forward = new Vector3(0, 0, 1);
  const pieces = Array.from({ length: 27 }, (_, i) => {
    const home = new Vector3(
      (i % 3) - 1,
      (Math.floor(i / 3) % 3) - 1,
      Math.floor(i / 9) - 1,
    );
    const faces = colors.map((color, face) =>
      home.getComponent(face >> 1) === (face % 2 ? -1 : 1) ? color : core,
    );
    const mesh = new Mesh(geometry, chassis);
    if (renderer)
      faces.forEach((tone, side) => {
        if (tone === core) return;
        const normal = axes[side >> 1]
          .clone()
          .multiplyScalar(side % 2 ? -1 : 1);
        const tile = new Mesh(cap, tone === white ? porcelain : cobalt);
        tile.position.copy(normal).multiplyScalar(0.409);
        tile.quaternion.setFromUnitVectors(forward, normal);
        mesh.add(tile);
      });
    root.add(mesh);
    return { home, mesh, faces };
  });

  // The centre stays on the same face throughout every outer-layer turn.
  const badge = new PlaneGeometry(0.51, 0.51);
  const logo = new Image();
  const inks = [blue, white].map((tone) => {
    const stamp = document.createElement('canvas');
    stamp.width = stamp.height = 256;
    const map = new CanvasTexture(stamp);
    map.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({map,transparent:true});
    return {tone,stamp,map,material};
  });
  logo.onload = () => {
    for (const {tone,stamp,map} of inks) {
      const ctx = stamp.getContext('2d')!;
      const size = logo.width * .34;
      ctx.drawImage(logo,(logo.width-size)/2,(logo.height-size)/2,size,size,0,0,256,256);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = tone.getStyle();
      ctx.fillRect(0,0,256,256);
      map.needsUpdate = true;
    }
    schedule();
  };
  logo.src = logoUrl;
  const marks = colors.map((tone,side) => {
    const normal = axes[side >> 1].clone().multiplyScalar(side % 2 ? -1 : 1);
    const {material,stamp} = inks[tone === blue ? 1 : 0];
    const mark = new Mesh(badge,material);
    mark.position.copy(normal).multiplyScalar(1.506);
    mark.quaternion.setFromUnitVectors(forward,normal);
    root.add(mark);
    return {mark,stamp};
  });

  // Reconstruct from solved coordinates so reversing midway never accumulates drift.
  function pose(progress: number) {
    for (const { home, mesh } of pieces) {
      mesh.position.copy(home);
      mesh.quaternion.identity();
      for (let i = 0; i < progress; i++) {
        const [axis, layer, direction] = turns[i];
        if (Math.round(mesh.position.getComponent(axis)) !== layer) continue;
        const fraction = Math.min(1, progress - i);
        const angle =
          ((direction * Math.PI) / 2) *
          fraction *
          fraction *
          (3 - 2 * fraction);
        mesh.position.applyAxisAngle(axes[axis], angle);
        mesh.rotateOnWorldAxis(axes[axis], angle);
      }
    }
  }

  // Project the same moving pieces on devices without WebGL.
  function paintFlat(ctx: CanvasRenderingContext2D) {
    camera.updateMatrixWorld();
    root.updateMatrixWorld();
    const faces = pieces.flatMap(({ mesh, faces }) =>
      faces.flatMap((paint, index) => {
        const axis = index >> 1;
        const normal = axes[axis].clone().multiplyScalar(index % 2 ? -1 : 1);
        const centre = normal
          .clone()
          .multiplyScalar(0.48)
          .applyMatrix4(mesh.matrixWorld);
        normal.transformDirection(mesh.matrixWorld);
        if (normal.dot(camera.position.clone().sub(centre)) <= 0) return [];
        const points = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) =>
          new Vector3()
            .setComponent(axis, index % 2 ? -0.48 : 0.48)
            .setComponent((axis + 1) % 3, 0.48 * a)
            .setComponent((axis + 2) % 3, 0.48 * b)
            .applyMatrix4(mesh.matrixWorld)
            .project(camera),
        );
        return [
          {
            points,
            depth: centre.z,
            color: paint
              .clone()
              .multiplyScalar(0.8 + 0.2 * normal.y)
              .getStyle(),
          },
        ];
      }),
    );
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const face of faces.sort((a, b) => a.depth - b.depth)) {
      ctx.beginPath();
      for (const point of face.points)
        ctx.lineTo(
          ((1 + point.x) * canvas.width) / 2,
          ((1 - point.y) * canvas.height) / 2,
        );
      ctx.closePath();
      ctx.fillStyle = face.color;
      ctx.fill();
    }
    for (const {mark,stamp} of marks) {
      const project = (x:number,y:number) => new Vector3(x,y,0).applyMatrix4(mark.matrixWorld).project(camera);
      const p = project(0,0), right = project(.51,0).sub(p), down = project(0,-.51).sub(p);
      if(right.x*down.y-right.y*down.x >= 0) continue;
      const w=canvas.width/2, h=canvas.height/2;
      ctx.save();
      ctx.setTransform(right.x*w,-right.y*h,down.x*w,-down.y*h,(1+p.x)*w,(1-p.y)*h);
      ctx.drawImage(stamp,-.5,-.5,1,1);
      ctx.restore();
    }
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let progress = 8,
    target = 8,
    frame = 0,
    last = 0;
  let pitch = 0.49,
    yaw = -0.65,
    hoverX = 0,
    hoverY = 0;
  root.rotation.set(pitch, yaw, 0);
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    const dt = Math.min(50, now - last);
    last = now;
    const speed = reduced.matches
      ? 8
      : dt / Math.max(130, 340 - Math.abs(target - progress) * 36);
    progress +=
      Math.sign(target - progress) *
      Math.min(speed, Math.abs(target - progress));
    pose(progress);
    const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 90);
    root.rotation.x += (pitch + hoverY - root.rotation.x) * ease;
    root.rotation.y += (yaw + hoverX - root.rotation.y) * ease;
    if (paper) paintFlat(paper);
    else renderer?.render(scene, camera);
    if (
      progress !== target ||
      Math.abs(pitch + hoverY - root.rotation.x) +
        Math.abs(yaw + hoverX - root.rotation.y) >
        0.001
    )
      schedule();
  }
  let drag: { x: number; y: number; pitch: number; yaw: number } | undefined;
  function start(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pitch += hoverY;
    yaw += hoverX;
    hoverX = hoverY = 0;
    drag = { x: e.clientX, y: e.clientY, pitch, yaw };
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return;
    const rect = canvas.getBoundingClientRect();
    if (drag) {
      yaw = drag.yaw + ((e.clientX - drag.x) * 6) / rect.width;
      pitch = drag.pitch + ((e.clientY - drag.y) * 6) / rect.height;
    } else if (e.pointerType === 'mouse' && !reduced.matches) {
      hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.65;
      hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
    }
    schedule();
  }
  function reset() {
    drag = undefined;
    hoverX = hoverY = 0;
    schedule();
  }
  function keyboard(e: KeyboardEvent) {
    const turn = Math.PI / 2;
    if (e.key === 'ArrowRight') yaw += turn;
    else if (e.key === 'ArrowLeft') yaw -= turn;
    else if (e.key === 'ArrowUp') pitch -= turn;
    else if (e.key === 'ArrowDown') pitch += turn;
    else if (e.key === 'Home') {
      yaw = -0.65;
      pitch = 0.49;
    } else return;
    e.preventDefault();
    reset();
  }
  function resize() {
    renderer?.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)));
    renderer?.setSize(canvas.clientWidth, canvas.clientHeight, false);
    schedule();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener('pointerdown', start, options);
  canvas.addEventListener('pointermove', move, options);
  canvas.addEventListener('pointerleave', reset, options);
  canvas.addEventListener('lostpointercapture', reset, options);
  canvas.addEventListener('keydown', keyboard, options);
  canvas.addEventListener('webglcontextrestored', schedule, options);
  reduced.addEventListener('change', reset, options);
  resize();
  return {
    stage(value: number) {
      target = remaining[value];
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      events.abort();
      geometry.dispose();
      cap.dispose();
      badge.dispose();
      logo.onload = null;
      inks.forEach(({material,map}) => { material.dispose(); map.dispose(); });
      chassis.dispose();
      porcelain.dispose();
      cobalt.dispose();
      renderer?.dispose();
    },
  };
}

// Two soft studio reflections travel across the curved tile edges as the cube turns.
function finish(tone: Color, frame: boolean) {
  return new ShaderMaterial({
    uniforms: { tone: { value: tone }, frame: { value: frame } },
    vertexShader: `
      varying vec3 viewPoint;
      varying vec3 viewNormal;
      uniform bool frame;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        viewPoint = p.xyz;
        vec3 curve = frame ? vec3(0.) : vec3(position.xy * .14,0.);
        viewNormal = normalMatrix * normalize(normal + curve);
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 tone;
      uniform bool frame;
      varying vec3 viewPoint;
      varying vec3 viewNormal;
      void main() {
        vec3 n = normalize(viewNormal);
        vec3 v = normalize(-viewPoint);
        vec3 r = reflect(-v,n);
        float edge = pow(1.-max(0.,dot(n,v)),3.);
        float sky = smoothstep(-.65,.95,n.y);
        float key = max(0.,dot(n,normalize(vec3(-.5,.9,.65))));
        float height = smoothstep(-2.3,2.3,viewPoint.y);
        vec3 fill = mix(vec3(.34,.43,.62),vec3(.86,.91,1.),sky);
        vec3 base = tone * (fill + .34*key - .16*n.x) * (.63 + .43*height);
        float softbox = smoothstep(.66,1.,dot(r,normalize(vec3(-.8,.52,.25))));
        float strip = smoothstep(.91,.995,dot(r,normalize(vec3(.9,.38,-.25))));
        float glint = pow(max(0.,dot(r,normalize(vec3(-.5,.84,.25)))),48.);
        float light = .085*softbox + .48*strip + .6*glint + .34*edge;
        vec3 result = min(base,vec3(.91,.93,.96)) + vec3(.76,.87,1.) * light;
        if(frame) result = base*.38 + vec3(.54,.68,1.) * (light*.62 + .035*sky);
        gl_FragColor = vec4(result,1.);
        #include <colorspace_fragment>
      }
    `,
  });
}
