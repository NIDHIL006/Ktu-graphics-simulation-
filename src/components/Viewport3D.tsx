import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Grid,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { EGSimulationState, ProjectionMode } from '../types/eg';
import {
  solveConcept1,
  solveConcept3,
  solveModule1Line,
  solveModule1QA1,
  solveModule1QA3,
  solveModule1QA4,
  solveModule1QA5,
  solveModule1QA6,
  solveModule1QA7,
  solveModule1QA8,
  solveModule1QA9,
  solveModule2AxisRules,
  solveModule2QA1,
  solveModule2QA2,
  solveModule2QA3,
  solveModule2QA4,
  solveModule2QA5,
  solveModule2QA6,
  solveModule2QA7,
  solveModule2QA8,
  solveModule3BaseConditions,
  solveModule3CuttingPlanes,
  solveModule3QA1,
  solveModule3QA2,
  solveModule3QA3,
  solveModule3QA4,
  solveModule3QA5,
  solveModule3QA6,
  solveModule3QA7,
  solveModule3QA8,
  solveModule3QA9,
  solveModule3QA10,
  solveModule3QA11,
  ISO_SCALE_FACTOR,
  IsoSolidPart,
  solveModule4Concept1,
  solveModule4QA1,
  solveModule4QA2,
  solveModule4QA3,
  solveModule4QA4,
  solveModule4QA5,
  solveModule4QA6,
  Vec3,
} from '../math/egGeometry';

interface Viewport3DProps {
  state: EGSimulationState;
  activeStep: number;
  projectionMode: ProjectionMode;
  onProjectionModeChange: (mode: ProjectionMode) => void;
}

const SCALE = 0.05;

function toThreeVec(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v.x * SCALE, v.y * SCALE, v.z * SCALE);
}

function buildPolygonGeometry(vertices: Vec3[], faces: number[][]): THREE.BufferGeometry {
  const positions: number[] = [];
  faces.forEach((face) => {
    if (face.length < 3) return;
    for (let i = 1; i < face.length - 1; i++) {
      const a = vertices[face[0]];
      const b = vertices[face[i]];
      const c = vertices[face[i + 1]];
      if (!a || !b || !c) continue;
      positions.push(a.x * SCALE, a.y * SCALE, a.z * SCALE);
      positions.push(b.x * SCALE, b.y * SCALE, b.z * SCALE);
      positions.push(c.x * SCALE, c.y * SCALE, c.z * SCALE);
    }
  });
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.computeVertexNormals();
  return geom;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
    const sprite = child as THREE.Sprite;
    if (sprite.isSprite && sprite.material.map) {
      sprite.material.map.dispose();
    }
  });
}

function createTextSprite(text: string, colorHex: string, bgHex = 'rgba(255,255,255,0.9)'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = '600 28px "IBM Plex Mono", monospace';
  const textW = ctx.measureText(text).width;
  const boxW = Math.min(244, textW + 28);
  const boxH = 44;
  const bx = (canvas.width - boxW) / 2;
  const by = (canvas.height - boxH) / 2;

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.44, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function createDashedLine(a: THREE.Vector3, b: THREE.Vector3, color: number): THREE.Line {
  const geom = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.14,
    gapSize: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  const line = new THREE.Line(geom, mat);
  line.computeLineDistances();
  return line;
}

function createSolidLine(a: THREE.Vector3, b: THREE.Vector3, color: number): THREE.Line {
  const geom = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineBasicMaterial({ color });
  return new THREE.Line(geom, mat);
}

function createPointMarker(pos: THREE.Vector3, color: number, radius = 0.08): THREE.Mesh {
  const geom = new THREE.SphereGeometry(radius, 16, 16);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.copy(pos);
  return mesh;
}

function createCylinderSegment(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  material: THREE.Material
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, dir.length());
  const geom = new THREE.CylinderGeometry(radius, radius, len, 14);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  state,
  activeStep,
  projectionMode,
  onProjectionModeChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [horizAngle, setHorizAngle] = useState<number>(38);
  const [vertAngle, setVertAngle] = useState<number>(24);
  const [showPlanes, setShowPlanes] = useState(true);
  const [showProjectors, setShowProjectors] = useState(true);
  const [explodeCut, setExplodeCut] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const isSliderDrivingRef = useRef(false);

  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    perspCamera: THREE.PerspectiveCamera;
    orthoCamera: THREE.OrthographicCamera;
    activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    defaultPlanesGroup: THREE.Group;
    modelGroup: THREE.Group;
    requestRender: () => void;
    isSoftwareGl: boolean;
    frustumSize: number;
    aspect: number;
  } | null>(null);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(100, container.clientWidth);
    const height = Math.max(100, container.clientHeight);
    const aspect = width / height;
    const frustumSize = 8.8;

    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.Fog(0xf1f5f9, 20, 44);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const perspCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 100);
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      100
    );

    const initDist = 9.5;
    const hRad = (38 * Math.PI) / 180;
    const vRad = (24 * Math.PI) / 180;
    perspCamera.position.set(
      initDist * Math.cos(vRad) * Math.sin(hRad),
      initDist * Math.sin(vRad) + 0.6,
      initDist * Math.cos(vRad) * Math.cos(hRad)
    );
    orthoCamera.position.copy(perspCamera.position);

    const controls = new OrbitControls(perspCamera, canvas);
    controls.enableDamping = false;
    controls.target.set(0, 0.6, 0);
    controls.minDistance = 2.8;
    controls.maxDistance = 22;

    // 3-Point Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.75);
    keyLight.position.set(6, 10, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.75);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Default 1st-Quadrant HP/VP planes (used in Concept 2 and Modules 2-4)
    const defaultPlanesGroup = new THREE.Group();
    scene.add(defaultPlanesGroup);

    const hpGeom = new THREE.PlaneGeometry(10, 5.5);
    const hpMat = new THREE.MeshPhysicalMaterial({
      color: 0xd1fae5,
      roughness: 0.45,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const hpMesh = new THREE.Mesh(hpGeom, hpMat);
    hpMesh.rotation.x = -Math.PI / 2;
    hpMesh.position.set(0, 0, 2.75);
    defaultPlanesGroup.add(hpMesh);

    const hpGrid = new THREE.GridHelper(10, 20, 0x10b981, 0xa7f3d0);
    hpGrid.position.set(0, 0.004, 2.75);
    hpGrid.scale.z = 0.55;
    (hpGrid.material as THREE.Material).transparent = true;
    (hpGrid.material as THREE.Material).opacity = 0.45;
    defaultPlanesGroup.add(hpGrid);

    const vpGeom = new THREE.PlaneGeometry(10, 5.5);
    const vpMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.45,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const vpMesh = new THREE.Mesh(vpGeom, vpMat);
    vpMesh.position.set(0, 2.75, 0);
    defaultPlanesGroup.add(vpMesh);

    const xyBar = createCylinderSegment(
      new THREE.Vector3(-5.2, 0, 0),
      new THREE.Vector3(5.2, 0, 0),
      0.028,
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    defaultPlanesGroup.add(xyBar);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, perspCamera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const ctx = sceneCtxRef.current;
        if (!ctx) return;
        ctx.controls.update();
        ctx.renderer.render(ctx.scene, ctx.activeCamera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (ctx.isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    sceneCtxRef.current = {
      scene,
      perspCamera,
      orthoCamera,
      activeCamera: perspCamera,
      renderer,
      controls,
      defaultPlanesGroup,
      modelGroup,
      requestRender,
      isSoftwareGl,
      frustumSize,
      aspect,
    };

    // Sync sliders back whenever user drags OrbitControls directly
    const onControlChange = () => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return;
      if (!isSliderDrivingRef.current) {
        const offset = new THREE.Vector3().subVectors(
          ctx.activeCamera.position,
          ctx.controls.target
        );
        const r = Math.max(0.1, offset.length());
        const vDeg = Math.round((Math.asin(THREE.MathUtils.clamp(offset.y / r, -1, 1)) * 180) / Math.PI);
        const hDeg = Math.round((Math.atan2(offset.x, offset.z) * 180) / Math.PI);
        setVertAngle(THREE.MathUtils.clamp(vDeg, -89, 89));
        setHorizAngle(hDeg);
      }
      requestRender();
    };
    controls.addEventListener('change', onControlChange);

    let resizeRafId = 0;
    let lastW = Math.round(width);
    let lastH = Math.round(height);
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(100, Math.round(entry.contentRect.width));
      const h = Math.max(100, Math.round(entry.contentRect.height));
      if (w === lastW && h === lastH) return;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        const ctx = sceneCtxRef.current;
        if (!ctx) return;
        lastW = w;
        lastH = h;
        const asp = w / h;
        ctx.aspect = asp;
        ctx.perspCamera.aspect = asp;
        ctx.perspCamera.updateProjectionMatrix();
        ctx.orthoCamera.left = (-ctx.frustumSize * asp) / 2;
        ctx.orthoCamera.right = (ctx.frustumSize * asp) / 2;
        ctx.orthoCamera.top = ctx.frustumSize / 2;
        ctx.orthoCamera.bottom = -ctx.frustumSize / 2;
        ctx.orthoCamera.updateProjectionMatrix();
        ctx.renderer.setSize(w, h, false);
        ctx.requestRender();
      });
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObject3D(scene);
      scene.environment?.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      sceneCtxRef.current = null;
    };
  }, []);

  // Apply Horizontal & Vertical Linear Angle Navigator changes to camera
  const applyAnglesToCamera = (nextHorizDeg: number, nextVertDeg: number) => {
    setHorizAngle(nextHorizDeg);
    setVertAngle(nextVertDeg);
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    const cam = ctx.activeCamera;
    const dist = Math.max(4, cam.position.distanceTo(ctx.controls.target));
    const hRad = (nextHorizDeg * Math.PI) / 180;
    const vRad = (THREE.MathUtils.clamp(nextVertDeg, -89, 89) * Math.PI) / 180;

    isSliderDrivingRef.current = true;
    cam.position.set(
      ctx.controls.target.x + dist * Math.cos(vRad) * Math.sin(hRad),
      ctx.controls.target.y + dist * Math.sin(vRad),
      ctx.controls.target.z + dist * Math.cos(vRad) * Math.cos(hRad)
    );
    ctx.controls.update();
    ctx.requestRender();
    isSliderDrivingRef.current = false;
  };

  // Switch Perspective <-> Orthographic
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const prevCam = ctx.activeCamera;
    const nextCam = projectionMode === 'orthographic' ? ctx.orthoCamera : ctx.perspCamera;
    if (prevCam !== nextCam) {
      nextCam.position.copy(prevCam.position);
      nextCam.quaternion.copy(prevCam.quaternion);
      ctx.activeCamera = nextCam;
      ctx.controls.object = nextCam;
      ctx.controls.update();
      ctx.requestRender();
    }
  }, [projectionMode]);

  // Adjust camera target Y depending on whether we are in Concept 1 (centered at 0,0,0) or 1st-quadrant object
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    if (state.activeSimId === 'm1_c1_planes') {
      ctx.controls.target.set(0, 0, 0);
    } else {
      ctx.controls.target.set(0, 1.1, 0.5);
    }
    ctx.controls.update();
    ctx.requestRender();
  }, [state.activeSimId]);

  // Toggle default planes visibility (Concept 1 draws its own 4-quadrant planes!)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.defaultPlanesGroup.visible =
      showPlanes && state.activeSimId !== 'm1_c1_planes';
    ctx.requestRender();
  }, [showPlanes, state.activeSimId]);

  // Build 3D geometry for active simulation
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    while (ctx.modelGroup.children.length > 0) {
      const child = ctx.modelGroup.children[0];
      ctx.modelGroup.remove(child);
      disposeObject3D(child);
    }

    const g = ctx.modelGroup;
    const isVis = (key: string) => state.lineVisibility[key] !== false;

    const primarySolidMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    const secondarySolidMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.32,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    const sectionCapMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.42,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const ghostCapMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.5,
      metalness: 0.1,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a });

    const addPolyMeshWithEdges = (
      vertices: Vec3[],
      faces: number[][],
      mat: THREE.Material,
      offsetVec?: THREE.Vector3
    ) => {
      const geom = buildPolygonGeometry(vertices, faces);
      const mesh = new THREE.Mesh(geom, mat);
      if (offsetVec) mesh.position.copy(offsetVec);
      g.add(mesh);
      const edges = new THREE.EdgesGeometry(geom, 14);
      const edgeLines = new THREE.LineSegments(edges, edgeMat);
      if (offsetVec) edgeLines.position.copy(offsetVec);
      g.add(edgeLines);
    };

    // =========================================================================
    // CONCEPT 1: FOUR-QUADRANTED PLANE (HP + VP) & X-Y REFERENCE LINE
    // =========================================================================
    if (state.activeSimId === 'm1_c1_planes') {
      const c1 = state.c1;
      const sol = solveConcept1(c1);
      const planeW = 7.6;
      const halfH = 2.8;
      const unfoldRad = (c1.unfoldAngle * Math.PI) / 180;

      if (isVis('vpPlane')) {
        // Vertical Plane (VP): upper (+Y) and lower (-Y) halves
        const vpUpperMat = new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          roughness: 0.4,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const vpLowerMat = new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          roughness: 0.45,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const vpUpper = new THREE.Mesh(new THREE.PlaneGeometry(planeW, halfH), vpUpperMat);
        vpUpper.position.set(0, halfH / 2, 0);
        g.add(vpUpper);
        g.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.PlaneGeometry(planeW, halfH)),
            new THREE.LineBasicMaterial({ color: 0x0284c7 })
          ).translateY(halfH / 2)
        );

        const vpLower = new THREE.Mesh(new THREE.PlaneGeometry(planeW, halfH), vpLowerMat);
        vpLower.position.set(0, -halfH / 2, 0);
        g.add(vpLower);
        g.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.PlaneGeometry(planeW, halfH)),
            new THREE.LineBasicMaterial({ color: 0x7dd3fc })
          ).translateY(-halfH / 2)
        );

        const vpLbl = createTextSprite('VP (Front View)', '#0369A1');
        vpLbl.position.set(-2.3, halfH - 0.35, 0.02);
        g.add(vpLbl);
      }

      // Horizontal Plane (HP) hinged around X-Y line!
      const hpPivot = new THREE.Group();
      hpPivot.rotation.x = unfoldRad;
      g.add(hpPivot);

      if (isVis('hpPlane')) {
        const hpFrontMat = new THREE.MeshPhysicalMaterial({
          color: 0xa7f3d0,
          roughness: 0.4,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const hpRearMat = new THREE.MeshPhysicalMaterial({
          color: 0xd1fae5,
          roughness: 0.45,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const hpFront = new THREE.Mesh(new THREE.PlaneGeometry(planeW, halfH), hpFrontMat);
        hpFront.rotation.x = -Math.PI / 2;
        hpFront.position.set(0, 0, halfH / 2);
        hpPivot.add(hpFront);

        const hpFrontBorder = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.PlaneGeometry(planeW, halfH)),
          new THREE.LineBasicMaterial({ color: 0x059669 })
        );
        hpFrontBorder.rotation.x = -Math.PI / 2;
        hpFrontBorder.position.set(0, 0, halfH / 2);
        hpPivot.add(hpFrontBorder);

        const hpRear = new THREE.Mesh(new THREE.PlaneGeometry(planeW, halfH), hpRearMat);
        hpRear.rotation.x = -Math.PI / 2;
        hpRear.position.set(0, 0, -halfH / 2);
        hpPivot.add(hpRear);

        const hpRearBorder = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.PlaneGeometry(planeW, halfH)),
          new THREE.LineBasicMaterial({ color: 0x6ee7b7 })
        );
        hpRearBorder.rotation.x = -Math.PI / 2;
        hpRearBorder.position.set(0, 0, -halfH / 2);
        hpPivot.add(hpRearBorder);

        const hpLbl = createTextSprite('HP (Top View)', '#047857');
        hpLbl.position.set(-2.3, 0.04, halfH - 0.4);
        hpPivot.add(hpLbl);
      }

      // 3D Clockwise Rotation Arc indicator
      if (c1.unfoldAngle > 2 && isVis('arcCW')) {
        const arcPts: THREE.Vector3[] = [];
        const arcR = 1.65;
        const arcX = planeW / 2 - 0.45;
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
          const a = (unfoldRad * i) / steps;
          arcPts.push(new THREE.Vector3(arcX, -arcR * Math.sin(a), arcR * Math.cos(a)));
        }
        const arcGeom = new THREE.BufferGeometry().setFromPoints(arcPts);
        const arcMat = new THREE.LineDashedMaterial({ color: 0xd97706, dashSize: 0.14, gapSize: 0.08 });
        const arcLine = new THREE.Line(arcGeom, arcMat);
        arcLine.computeLineDistances();
        g.add(arcLine);
      }

      // Reference Line (X-Y line) along intersection of VP & HP (always visible)
      const xyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
      g.add(
        createCylinderSegment(
          new THREE.Vector3(-planeW / 2 - 0.35, 0, 0),
          new THREE.Vector3(planeW / 2 + 0.35, 0, 0),
          0.042,
          xyMat
        )
      );

      const xLbl = createTextSprite('X', '#0F172A');
      xLbl.position.set(-planeW / 2 - 0.7, 0, 0);
      g.add(xLbl);

      const yLbl = createTextSprite('Y', '#0F172A');
      yLbl.position.set(planeW / 2 + 0.7, 0, 0);
      g.add(yLbl);

      // Quadrant Badges (Q1, Q2, Q3, Q4)
      const qPositions: { q: 1 | 2 | 3 | 4; pos: [number, number, number]; label: string }[] = [
        { q: 1, pos: [2.5, 1.4, 1.4], label: '1st Quad' },
        { q: 2, pos: [2.5, 1.4, -1.4], label: '2nd Quad' },
        { q: 3, pos: [2.5, -1.4, -1.4], label: '3rd Quad' },
        { q: 4, pos: [2.5, -1.4, 1.4], label: '4th Quad' },
      ];
      qPositions.forEach((item) => {
        const isSel = c1.quadrantFocus === item.q;
        const sp = createTextSprite(
          item.label,
          isSel ? '#B45309' : '#475569',
          isSel ? 'rgba(254, 243, 199, 0.96)' : 'rgba(255,255,255,0.82)'
        );
        sp.position.set(...item.pos);
        sp.scale.set(1.25, 0.36, 1);
        g.add(sp);
      });

      // Sample Point inside active quadrant showing projections onto VP & HP
      if (c1.showSamplePoint && isVis('projRays')) {
        const P = toThreeVec(sol.sample3D);
        const pVP = new THREE.Vector3(P.x, P.y, 0.02);
        const pHP = new THREE.Vector3(P.x, 0.02, P.z);

        g.add(createPointMarker(P, 0xd97706, 0.12));
        const pLbl = createTextSprite('P', '#B45309');
        pLbl.position.set(P.x + 0.35, P.y + 0.25, P.z);
        pLbl.scale.set(0.65, 0.34, 1);
        g.add(pLbl);

        g.add(createPointMarker(pVP, 0x0284c7, 0.09));
        const pvLbl = createTextSprite("p' (FV)", '#0369A1');
        pvLbl.position.set(pVP.x + 0.72, pVP.y, 0.08);
        pvLbl.scale.set(1.05, 0.34, 1);
        g.add(pvLbl);

        hpPivot.add(createPointMarker(pHP, 0x059669, 0.09));
        const tvLbl = createTextSprite('p (TV)', '#047857');
        tvLbl.position.set(pHP.x + 0.72, 0.08, pHP.z);
        tvLbl.scale.set(1.05, 0.34, 1);
        hpPivot.add(tvLbl);

        if (showProjectors && c1.unfoldAngle < 5) {
          g.add(createDashedLine(P, pVP, 0x0284c7));
          g.add(createDashedLine(P, pHP, 0x059669));
          g.add(createDashedLine(pVP, new THREE.Vector3(P.x, 0, 0), 0x64748b));
          g.add(createDashedLine(pHP, new THREE.Vector3(P.x, 0, 0), 0x64748b));
        }
      }
    }

    // =========================================================================
    // CONCEPT 2: LINE AB IN FIRST QUADRANT
    // =========================================================================
    else if (state.activeSimId === 'm1_c2_line_q1') {
      const sol = solveModule1Line(state.m1);
      const A = toThreeVec(sol.A3D);
      const B = toThreeVec(sol.B3D);
      const aHP = new THREE.Vector3(A.x, 0.01, A.z);
      const bHP = new THREE.Vector3(B.x, 0.01, B.z);
      const aVP = new THREE.Vector3(A.x, A.y, 0.01);
      const bVP = new THREE.Vector3(B.x, B.y, 0.01);
      const a0 = new THREE.Vector3(A.x, 0.01, 0.01);
      const b0 = new THREE.Vector3(B.x, 0.01, 0.01);

      // True Length Line AB in 3D space
      if (isVis('tl')) {
        const tlMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.45 });
        g.add(createCylinderSegment(A, B, 0.055, tlMat));
        g.add(createPointMarker(A, 0x0f172a, 0.095));
        g.add(createPointMarker(B, 0x0f172a, 0.095));

        const lblA = createTextSprite('A', '#0F172A');
        lblA.position.set(A.x - 0.35, A.y + 0.25, A.z);
        lblA.scale.set(0.6, 0.34, 1);
        g.add(lblA);

        const lblB = createTextSprite('B (TL)', '#B45309');
        lblB.position.set(B.x + 0.55, B.y + 0.25, B.z);
        lblB.scale.set(0.95, 0.34, 1);
        g.add(lblB);
      }

      // Front View Line a'b' on VP
      if (isVis('fvl')) {
        const fvMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
        g.add(createCylinderSegment(aVP, bVP, 0.04, fvMat));
        g.add(createPointMarker(aVP, 0x0284c7, 0.08));
        g.add(createPointMarker(bVP, 0x0284c7, 0.08));
        const fvLbl = createTextSprite("a'b' (FVL)", '#0369A1');
        fvLbl.position.set((aVP.x + bVP.x) / 2, (aVP.y + bVP.y) / 2 + 0.35, 0.06);
        fvLbl.scale.set(1.2, 0.34, 1);
        g.add(fvLbl);
      }

      // Top View Line ab on HP
      if (isVis('tvl')) {
        const tvMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35 });
        g.add(createCylinderSegment(aHP, bHP, 0.04, tvMat));
        g.add(createPointMarker(aHP, 0x059669, 0.08));
        g.add(createPointMarker(bHP, 0x059669, 0.08));
        const tvLbl = createTextSprite('ab (TVL)', '#047857');
        tvLbl.position.set((aHP.x + bHP.x) / 2, 0.08, (aHP.z + bHP.z) / 2 + 0.35);
        tvLbl.scale.set(1.15, 0.34, 1);
        g.add(tvLbl);
      }

      if (showProjectors && isVis('projectors')) {
        // Projection rays onto HP & VP
        g.add(createDashedLine(A, aHP, 0x059669));
        g.add(createDashedLine(B, bHP, 0x059669));
        g.add(createDashedLine(A, aVP, 0x0284c7));
        g.add(createDashedLine(B, bVP, 0x0284c7));

        // End projectors to a0, b0 on XY
        g.add(createDashedLine(aHP, a0, 0x94a3b8));
        g.add(createDashedLine(aVP, a0, 0x94a3b8));
        g.add(createDashedLine(bHP, b0, 0x94a3b8));
        g.add(createDashedLine(bVP, b0, 0x94a3b8));

        if (state.m1.showEndProjectorDist) {
          g.add(createPointMarker(a0, 0x0f172a, 0.07));
          g.add(createPointMarker(b0, 0x0f172a, 0.07));
          const a0b0Lbl = createTextSprite('a₀b₀', '#0F172A');
          a0b0Lbl.position.set((a0.x + b0.x) / 2, -0.25, 0.1);
          a0b0Lbl.scale.set(0.75, 0.32, 1);
          g.add(a0b0Lbl);
        }
      }
    }

    // =========================================================================
    // QUESTION 1, QUESTION 2 & QUESTION 3: LINE AB PROJECTIONS & TRACES (HT, VT)
    // =========================================================================
    else if (
      state.activeSimId === 'm1_qa1_line_traces' ||
      state.activeSimId === 'm1_qa2_line_traces' ||
      state.activeSimId === 'm1_qa3_line_views'
    ) {
      const isQA3 = state.activeSimId === 'm1_qa3_line_views';
      const qaTracesParams =
        state.activeSimId === 'm1_qa2_line_traces' ? state.m1qa2 : state.m1qa1;
      const sol = isQA3 ? solveModule1QA3(state.m1qa3) : solveModule1QA1(qaTracesParams);
      const showTraces = isQA3 ? state.m1qa3.showTraces : qaTracesParams.showTraces;
      const A = toThreeVec(sol.A3D);
      const B = toThreeVec(sol.B3D);
      const aHP = new THREE.Vector3(A.x, 0.01, A.z);
      const bHP = new THREE.Vector3(B.x, 0.01, B.z);
      const aVP = new THREE.Vector3(A.x, A.y, 0.01);
      const bVP = new THREE.Vector3(B.x, B.y, 0.01);

      // Subtle Rear HP extension (-Z) for behind-VP HT, and lower VP (-Y) for below-HP VT
      if (showPlanes) {
        if (sol.ht3D && sol.ht3D.z < 0) {
          const rearHpMat = new THREE.MeshPhysicalMaterial({
            color: 0xd1fae5,
            roughness: 0.45,
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const rearHp = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), rearHpMat);
          rearHp.rotation.x = -Math.PI / 2;
          rearHp.position.set(0, 0, -1.6);
          g.add(rearHp);
        }
        if (sol.vt3D && sol.vt3D.y < 0) {
          const lowerVpMat = new THREE.MeshPhysicalMaterial({
            color: 0xe0f2fe,
            roughness: 0.45,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const lowerVp = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), lowerVpMat);
          lowerVp.position.set(0, -1.2, 0);
          g.add(lowerVp);
        }
      }

      // 3D Line AB
      if (isVis('tl')) {
        const tlMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.45 });
        g.add(createCylinderSegment(A, B, 0.055, tlMat));
        g.add(createPointMarker(A, 0x0f172a, 0.095));
        g.add(createPointMarker(B, 0x0f172a, 0.095));

        const lblA = createTextSprite('A', '#0F172A');
        lblA.position.set(A.x - 0.35, A.y + 0.25, A.z);
        lblA.scale.set(0.55, 0.32, 1);
        g.add(lblA);

        const lblB = createTextSprite('B', '#0F172A');
        lblB.position.set(B.x + 0.35, B.y + 0.25, B.z);
        lblB.scale.set(0.55, 0.32, 1);
        g.add(lblB);
      }

      if (isVis('fvl')) {
        const fvMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
        g.add(createCylinderSegment(aVP, bVP, 0.04, fvMat));
        g.add(createPointMarker(aVP, 0x0284c7, 0.08));
        g.add(createPointMarker(bVP, 0x0284c7, 0.08));
      }

      if (isVis('tvl')) {
        const tvMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35 });
        g.add(createCylinderSegment(aHP, bHP, 0.04, tvMat));
        g.add(createPointMarker(aHP, 0x059669, 0.08));
        g.add(createPointMarker(bHP, 0x059669, 0.08));
      }

      if (showProjectors && isVis('projectors')) {
        g.add(createDashedLine(A, aHP, 0x059669));
        g.add(createDashedLine(B, bHP, 0x059669));
        g.add(createDashedLine(A, aVP, 0x0284c7));
        g.add(createDashedLine(B, bVP, 0x0284c7));
      }

      if (showTraces && isVis('traces')) {
        if (sol.ht3D && sol.hPrimeX !== null) {
          const HT3 = toThreeVec(sol.ht3D);
          const hP3 = new THREE.Vector3(sol.hPrimeX * SCALE, 0.01, 0.01);
          g.add(createDashedLine(A, HT3, 0xdc2626));
          g.add(createDashedLine(aVP, hP3, 0x0284c7));
          g.add(createDashedLine(aHP, HT3, 0x059669));
          g.add(createDashedLine(hP3, HT3, 0xdc2626));
          g.add(createPointMarker(HT3, 0xdc2626, 0.095));
          const htLbl = createTextSprite('HT', '#DC2626');
          htLbl.position.set(HT3.x - 0.35, HT3.y + 0.28, HT3.z);
          htLbl.scale.set(0.75, 0.34, 1);
          g.add(htLbl);
        }

        if (sol.vt3D && sol.vX !== null) {
          const VT3 = toThreeVec(sol.vt3D);
          const v3 = new THREE.Vector3(sol.vX * SCALE, 0.01, 0.01);
          g.add(createDashedLine(A, VT3, 0x7c3aed));
          g.add(createDashedLine(aHP, v3, 0x059669));
          g.add(createDashedLine(aVP, VT3, 0x0284c7));
          g.add(createDashedLine(v3, VT3, 0x7c3aed));
          g.add(createPointMarker(VT3, 0x7c3aed, 0.095));
          const vtLbl = createTextSprite('VT', '#7C3AED');
          vtLbl.position.set(VT3.x - 0.35, VT3.y + (VT3.y < 0 ? -0.28 : 0.28), VT3.z + 0.15);
          vtLbl.scale.set(0.75, 0.34, 1);
          g.add(vtLbl);
        }
      }
    }

    // =========================================================================
    // QUESTION 4: LINE MN (FVL=70, m0n0=60)
    // =========================================================================
    else if (state.activeSimId === 'm1_qa4_line_mn') {
      const sol = solveModule1QA4(state.m1qa4);
      const M = toThreeVec(sol.A3D);
      const N = toThreeVec(sol.B3D);
      const mHP = new THREE.Vector3(M.x, 0.01, M.z);
      const nHP = new THREE.Vector3(N.x, 0.01, N.z);
      const mVP = new THREE.Vector3(M.x, M.y, 0.01);
      const nVP = new THREE.Vector3(N.x, N.y, 0.01);
      const m0 = new THREE.Vector3(M.x, 0.01, 0.01);
      const n0 = new THREE.Vector3(N.x, 0.01, 0.01);

      if (isVis('tl')) {
        const tlMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.45 });
        g.add(createCylinderSegment(M, N, 0.055, tlMat));
        g.add(createPointMarker(M, 0x0f172a, 0.095));
        g.add(createPointMarker(N, 0x0f172a, 0.095));

        const lblM = createTextSprite('M', '#0F172A');
        lblM.position.set(M.x - 0.35, M.y + 0.25, M.z);
        lblM.scale.set(0.55, 0.32, 1);
        g.add(lblM);

        const lblN = createTextSprite('N (TL)', '#B45309');
        lblN.position.set(N.x + 0.55, N.y + 0.25, N.z);
        lblN.scale.set(0.95, 0.34, 1);
        g.add(lblN);
      }

      if (isVis('fvl')) {
        const fvMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
        g.add(createCylinderSegment(mVP, nVP, 0.04, fvMat));
        g.add(createPointMarker(mVP, 0x0284c7, 0.08));
        g.add(createPointMarker(nVP, 0x0284c7, 0.08));
        const fvLbl = createTextSprite("m'n' (FVL)", '#0369A1');
        fvLbl.position.set((mVP.x + nVP.x) / 2, (mVP.y + nVP.y) / 2 + 0.35, 0.06);
        fvLbl.scale.set(1.25, 0.34, 1);
        g.add(fvLbl);
      }

      if (isVis('tvl')) {
        const tvMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35 });
        g.add(createCylinderSegment(mHP, nHP, 0.04, tvMat));
        g.add(createPointMarker(mHP, 0x059669, 0.08));
        g.add(createPointMarker(nHP, 0x059669, 0.08));
        const tvLbl = createTextSprite('mn (TVL)', '#047857');
        tvLbl.position.set((mHP.x + nHP.x) / 2, 0.08, (mHP.z + nHP.z) / 2 + 0.35);
        tvLbl.scale.set(1.2, 0.34, 1);
        g.add(tvLbl);
      }

      if (showProjectors && isVis('projectors')) {
        g.add(createDashedLine(M, mHP, 0x059669));
        g.add(createDashedLine(N, nHP, 0x059669));
        g.add(createDashedLine(M, mVP, 0x0284c7));
        g.add(createDashedLine(N, nVP, 0x0284c7));
        g.add(createDashedLine(mHP, m0, 0x94a3b8));
        g.add(createDashedLine(mVP, m0, 0x94a3b8));
        g.add(createDashedLine(nHP, n0, 0x94a3b8));
        g.add(createDashedLine(nVP, n0, 0x94a3b8));
        g.add(createPointMarker(m0, 0x0f172a, 0.07));
        g.add(createPointMarker(n0, 0x0f172a, 0.07));
        const m0n0Lbl = createTextSprite('m₀n₀', '#0F172A');
        m0n0Lbl.position.set((m0.x + n0.x) / 2, -0.25, 0.1);
        m0n0Lbl.scale.set(0.8, 0.32, 1);
        g.add(m0n0Lbl);
      }
    }

    // =========================================================================
    // CONCEPT 3 & QUESTIONS 5–9: TRAPEZOIDAL METHOD
    // =========================================================================
    else if (
      state.activeSimId === 'm1_c3_trapezoid_rules' ||
      state.activeSimId === 'm1_qa5_trapezoid' ||
      state.activeSimId === 'm1_qa6_trapezoid_cross' ||
      state.activeSimId === 'm1_qa7_trapezoid_both' ||
      state.activeSimId === 'm1_qa8_trapezoid_vt' ||
      state.activeSimId === 'm1_qa9_trapezoid_onhp'
    ) {
      const isC3 = state.activeSimId === 'm1_c3_trapezoid_rules';
      const isQ6 = state.activeSimId === 'm1_qa6_trapezoid_cross';
      const isQ7 = state.activeSimId === 'm1_qa7_trapezoid_both';
      const isQ8 = state.activeSimId === 'm1_qa8_trapezoid_vt';
      const isQ9 = state.activeSimId === 'm1_qa9_trapezoid_onhp';
      const sol = isC3
        ? solveConcept3(state.c3)
        : isQ9
        ? solveModule1QA9(state.m1qa9)
        : isQ8
        ? solveModule1QA8(state.m1qa8)
        : isQ7
        ? solveModule1QA7(state.m1qa7)
        : isQ6
        ? solveModule1QA6(state.m1qa6)
        : solveModule1QA5(state.m1qa5);
      const showTraces = isC3
        ? true
        : isQ9
        ? state.m1qa9.showTraces
        : isQ8
        ? state.m1qa8.showTraces
        : isQ7
        ? state.m1qa7.showTraces
        : isQ6
        ? state.m1qa6.showTraces
        : state.m1qa5.showTraces;
      const A = toThreeVec(sol.A3D);
      const B = toThreeVec(sol.B3D);
      const aHP = new THREE.Vector3(A.x, 0.01, A.z);
      const bHP = new THREE.Vector3(B.x, 0.01, B.z);
      const aVP = new THREE.Vector3(A.x, A.y, 0.01);
      const bVP = new THREE.Vector3(B.x, B.y, 0.01);

      if (showPlanes) {
        if ((sol.ht3D && sol.ht3D.z < 0) || sol.B3D.z < 0) {
          const rearHpMat = new THREE.MeshPhysicalMaterial({
            color: 0xd1fae5,
            roughness: 0.45,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const rearHp = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.0), rearHpMat);
          rearHp.rotation.x = -Math.PI / 2;
          rearHp.position.set(0, 0, -1.5);
          g.add(rearHp);
        }
        if ((sol.vt3D && sol.vt3D.y < 0) || sol.B3D.y < 0) {
          const lowerVpMat = new THREE.MeshPhysicalMaterial({
            color: 0xe0f2fe,
            roughness: 0.45,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const lowerVp = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), lowerVpMat);
          lowerVp.position.set(0, -1.2, 0);
          g.add(lowerVp);
        }
      }

      if (isVis('tl')) {
        const tlMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.45 });
        g.add(createCylinderSegment(A, B, 0.055, tlMat));
        g.add(createPointMarker(A, 0x0f172a, 0.095));
        g.add(createPointMarker(B, 0x0f172a, 0.095));

        const lblA = createTextSprite('A', '#0F172A');
        lblA.position.set(A.x - 0.35, A.y + 0.25, A.z);
        lblA.scale.set(0.55, 0.32, 1);
        g.add(lblA);

        const lblB = createTextSprite('B (TL)', '#B45309');
        lblB.position.set(B.x + 0.55, B.y + 0.25, B.z);
        lblB.scale.set(0.95, 0.34, 1);
        g.add(lblB);
      }

      if (isVis('fvl')) {
        const fvMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
        g.add(createCylinderSegment(aVP, bVP, 0.04, fvMat));
        g.add(createPointMarker(aVP, 0x0284c7, 0.08));
        g.add(createPointMarker(bVP, 0x0284c7, 0.08));
      }

      if (isVis('tvl')) {
        const tvMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35 });
        g.add(createCylinderSegment(aHP, bHP, 0.04, tvMat));
        g.add(createPointMarker(aHP, 0x059669, 0.08));
        g.add(createPointMarker(bHP, 0x059669, 0.08));
      }

      if (showProjectors && isVis('projectors')) {
        g.add(createDashedLine(A, aHP, 0x059669));
        g.add(createDashedLine(B, bHP, 0x059669));
        g.add(createDashedLine(A, aVP, 0x0284c7));
        g.add(createDashedLine(B, bVP, 0x0284c7));
      }

      if (showTraces && isVis('traces')) {
        if (sol.ht3D && sol.hPrimeX !== null) {
          const HT3 = toThreeVec(sol.ht3D);
          const hP3 = new THREE.Vector3(sol.hPrimeX * SCALE, 0.01, 0.01);
          g.add(createDashedLine(A, HT3, 0xdc2626));
          g.add(createDashedLine(aVP, hP3, 0x0284c7));
          g.add(createDashedLine(aHP, HT3, 0x059669));
          g.add(createDashedLine(hP3, HT3, 0xdc2626));
          g.add(createPointMarker(HT3, 0xdc2626, 0.095));
          const htLbl = createTextSprite('HT', '#DC2626');
          htLbl.position.set(HT3.x - 0.35, HT3.y + 0.28, HT3.z);
          htLbl.scale.set(0.75, 0.34, 1);
          g.add(htLbl);
        }

        if (sol.vt3D && sol.vX !== null) {
          const VT3 = toThreeVec(sol.vt3D);
          const v3 = new THREE.Vector3(sol.vX * SCALE, 0.01, 0.01);
          g.add(createDashedLine(A, VT3, 0x7c3aed));
          g.add(createDashedLine(aHP, v3, 0x059669));
          g.add(createDashedLine(aVP, VT3, 0x0284c7));
          g.add(createDashedLine(v3, VT3, 0x7c3aed));
          g.add(createPointMarker(VT3, 0x7c3aed, 0.095));
          const vtLbl = createTextSprite('VT', '#7C3AED');
          vtLbl.position.set(VT3.x - 0.35, VT3.y + (VT3.y < 0 ? -0.28 : 0.28), VT3.z + 0.15);
          vtLbl.scale.set(0.75, 0.34, 1);
          g.add(vtLbl);
        }
      }
    }

    // =========================================================================
    // MODULE 2 CONCEPT 1: RULES FOR STARTING THE DRAWING (AXIS ⊥ HP vs VP)
    // =========================================================================
    else if (state.activeSimId === 'm2_c1_axis_rules') {
      const sol = solveModule2AxisRules(state.m2c1);
      const isHP = sol.axisPerpTo === 'HP';
      addPolyMeshWithEdges(sol.vertices, sol.faces, secondarySolidMat);

      const axA = toThreeVec(sol.axisStart);
      const axB = toThreeVec(sol.axisEnd);
      if (isVis('axis')) {
        const axisMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });
        g.add(createCylinderSegment(axA, axB, 0.04, axisMat));
        const lbl = createTextSprite(isHP ? 'Axis ⊥ HP' : 'Axis ⊥ VP', '#B45309');
        lbl.position.set(
          (axA.x + axB.x) / 2 + 0.65,
          (axA.y + axB.y) / 2 + (isHP ? 0.1 : 0.35),
          (axA.z + axB.z) / 2 + 0.1
        );
        lbl.scale.set(1.15, 0.34, 1);
        g.add(lbl);
      }

      if (showProjectors) {
        sol.edges.forEach(([i, j]) => {
          const p1 = toThreeVec(sol.vertices[i]);
          const p2 = toThreeVec(sol.vertices[j]);
          if (isVis('tv')) {
            g.add(createSolidLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
          }
          if (isVis('fv')) {
            g.add(createSolidLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
          }
        });

        if (isVis('projectors')) {
          sol.vertices.slice(0, Math.min(8, sol.vertices.length)).forEach((v) => {
            const pv = toThreeVec(v);
            g.add(createDashedLine(pv, new THREE.Vector3(pv.x, 0.015, pv.z), 0x94a3b8));
            g.add(createDashedLine(pv, new THREE.Vector3(pv.x, pv.y, 0.015), 0x94a3b8));
          });
        }

        const tvTag = createTextSprite(isHP ? '1. START: TV' : '2. Project: TV', '#047857');
        tvTag.position.set(0, 0.12, axB.z + (isHP ? 1.05 : 0.55));
        tvTag.scale.set(1.5, 0.36, 1);
        if (isVis('tv')) g.add(tvTag);

        const fvTag = createTextSprite(isHP ? '2. Project: FV' : '1. START: FV', '#0369A1');
        fvTag.position.set(0, (isHP ? axB.y + 0.45 : axA.y + 1.0), 0.12);
        fvTag.scale.set(1.5, 0.36, 1);
        if (isVis('fv')) g.add(fvTag);
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 1: SQUARE PYRAMID (50mm, 70mm, θ=45° HP, φ=60° VP)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa1_sq_pyramid') {
      const sol = solveModule2QA1(state.m2qa1);
      const activeSt = Math.min(state.m2qa1.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      // Center Stage 1 & Stage 2 horizontally in 3D view
      const avgX =
        stData.vertices.reduce((acc, v) => acc + v.x, 0) / stData.vertices.length;
      const shiftedVerts = stData.vertices.map((v) => ({ x: v.x - avgX, y: v.y, z: v.z }));
      const shiftedCenter = {
        x: stData.baseCenter.x - avgX,
        y: stData.baseCenter.y,
        z: stData.baseCenter.z,
      };

      addPolyMeshWithEdges(shiftedVerts, sol.faces, secondarySolidMat);

      // Highlight resting base edge ab on HP
      const pA = toThreeVec(shiftedVerts[0]);
      const pB = toThreeVec(shiftedVerts[1]);
      const edgeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
      g.add(createCylinderSegment(pA, pB, 0.045, edgeMat));

      // Labels for corners a, b, c, d, o
      sol.labels.forEach((lblText, idx) => {
        const pv = toThreeVec(shiftedVerts[idx]);
        g.add(createPointMarker(pv, idx === 4 ? 0xd97706 : 0x0f172a, idx === 4 ? 0.095 : 0.07));
        const sp = createTextSprite(lblText, idx === 4 ? '#B45309' : '#0F172A');
        sp.position.set(pv.x + 0.2, pv.y + 0.24, pv.z + 0.16);
        sp.scale.set(0.55, 0.3, 1);
        g.add(sp);
      });

      if (isVis('axis')) {
        const axA = toThreeVec(shiftedCenter);
        const axB = toThreeVec(shiftedVerts[4]);
        g.add(createDashedLine(axA, axB, 0xd97706));
      }

      if (showProjectors) {
        sol.edges.forEach(([i, j], ei) => {
          const p1 = toThreeVec(shiftedVerts[i]);
          const p2 = toThreeVec(shiftedVerts[j]);
          if (isVis('tv')) {
            const tvVis = stData.tvVisible[ei];
            if (tvVis) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            } else if (state.m2qa1.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const fvVis = stData.fvVisible[ei];
            if (fvVis) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            } else if (state.m2qa1.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            }
          }
        });
        if (isVis('projectors')) {
          const apex = toThreeVec(shiftedVerts[4]);
          g.add(createDashedLine(apex, new THREE.Vector3(apex.x, 0.015, apex.z), 0x94a3b8));
          g.add(createDashedLine(apex, new THREE.Vector3(apex.x, apex.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 2: PENTAGONAL PYRAMID (20mm, 60mm, SLANT oa θ=45°, φ=30°)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa2_pent_pyramid') {
      const sol = solveModule2QA2(state.m2qa2);
      const activeSt = Math.min(state.m2qa2.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const avgX =
        stData.vertices.reduce((acc, v) => acc + v.x, 0) / stData.vertices.length;
      const shiftedVerts = stData.vertices.map((v) => ({ x: v.x - avgX, y: v.y, z: v.z }));
      const shiftedCenter = {
        x: stData.baseCenter.x - avgX,
        y: stData.baseCenter.y,
        z: stData.baseCenter.z,
      };

      addPolyMeshWithEdges(shiftedVerts, sol.faces, secondarySolidMat);

      // Highlight slant edge oa (a = index 0, o = index 5)
      const pA = toThreeVec(shiftedVerts[0]);
      const pO = toThreeVec(shiftedVerts[5]);
      const slantMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
      g.add(createCylinderSegment(pA, pO, 0.042, slantMat));

      // Labels for corners a, b, c, d, e, o
      sol.labels.forEach((lblText, idx) => {
        const pv = toThreeVec(shiftedVerts[idx]);
        const isApex = idx === 5;
        const isCornerA = idx === 0;
        g.add(createPointMarker(pv, isApex || isCornerA ? 0xd97706 : 0x0f172a, isApex ? 0.095 : 0.068));
        const sp = createTextSprite(lblText, isApex ? '#B45309' : '#0F172A');
        sp.position.set(pv.x + 0.18, pv.y + 0.22, pv.z + 0.16);
        sp.scale.set(0.55, 0.3, 1);
        g.add(sp);
      });

      if (isVis('axis')) {
        const axA = toThreeVec(shiftedCenter);
        g.add(createDashedLine(axA, pO, 0xd97706));
      }

      if (showProjectors) {
        sol.edges.forEach(([i, j], ei) => {
          const p1 = toThreeVec(shiftedVerts[i]);
          const p2 = toThreeVec(shiftedVerts[j]);
          if (isVis('tv')) {
            const tvVis = stData.tvVisible[ei];
            if (tvVis) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            } else if (state.m2qa2.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const fvVis = stData.fvVisible[ei];
            if (fvVis) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            } else if (state.m2qa2.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            }
          }
        });
        if (isVis('projectors')) {
          g.add(createDashedLine(pO, new THREE.Vector3(pO.x, 0.015, pO.z), 0x94a3b8));
          g.add(createDashedLine(pO, new THREE.Vector3(pO.x, pO.y, 0.015), 0x94a3b8));
          g.add(createDashedLine(pA, new THREE.Vector3(pA.x, pA.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 3: CONE (Ø50mm, 65mm, GENERATOR oa ON HP & 50° TO VP)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa3_cone') {
      const sol = solveModule2QA3(state.m2qa3);
      const activeSt = Math.min(state.m2qa3.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const avgX =
        [...stData.ringPoints, stData.apex].reduce((acc, v) => acc + v.x, 0) /
        (stData.ringPoints.length + 1);
      const shiftV = (v: Vec3): Vec3 => ({ x: v.x - avgX, y: v.y, z: v.z });
      const ring = stData.ringPoints.map(shiftV);
      const basePts = stData.basePoints.map(shiftV);
      const apexV = shiftV(stData.apex);
      const centerV = shiftV(stData.baseCenter);

      // Build smooth 3D cone mesh from 36-point ring + apex
      const nR = ring.length;
      const coneVerts: Vec3[] = [...ring, apexV];
      const coneFaces: number[][] = [];
      coneFaces.push(Array.from({ length: nR }, (_, i) => nR - 1 - i));
      for (let i = 0; i < nR; i++) {
        coneFaces.push([i, (i + 1) % nR, nR]);
      }
      addPolyMeshWithEdges(coneVerts, coneFaces, secondarySolidMat);

      const pO = toThreeVec(apexV);
      const pA = toThreeVec(basePts[0]);
      const pC = toThreeVec(centerV);

      // Highlight resting generator oa on HP
      const genMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
      g.add(createCylinderSegment(pA, pO, 0.042, genMat));

      // Labels for apex o and key points a, c, e, g
      g.add(createPointMarker(pO, 0xd97706, 0.095));
      const oSp = createTextSprite('o', '#B45309');
      oSp.position.set(pO.x + 0.2, pO.y + 0.24, pO.z + 0.16);
      oSp.scale.set(0.55, 0.3, 1);
      g.add(oSp);

      sol.labels.forEach((lblText, idx) => {
        const pv = toThreeVec(basePts[idx]);
        g.add(createPointMarker(pv, idx === 0 ? 0xd97706 : 0x0f172a, idx === 0 ? 0.075 : 0.05));
        if (idx % 2 === 0) {
          const sp = createTextSprite(lblText, idx === 0 ? '#B45309' : '#0F172A');
          sp.position.set(pv.x + 0.16, pv.y + 0.18, pv.z + 0.16);
          sp.scale.set(0.5, 0.28, 1);
          g.add(sp);
        }
      });

      if (isVis('axis')) {
        g.add(createDashedLine(pC, pO, 0xd97706));
      }

      if (state.m2qa3.showGenerators && isVis('generators')) {
        basePts.forEach((bp, idx) => {
          if (idx === 0) return;
          g.add(createSolidLine(pO, toThreeVec(bp), 0x475569));
        });
      }

      if (showProjectors) {
        // Project base ring ellipse to FV & TV
        for (let i = 0; i < nR; i++) {
          const p1 = toThreeVec(ring[i]);
          const p2 = toThreeVec(ring[(i + 1) % nR]);
          if (isVis('tv')) {
            if (stData.ringTvVisible[i]) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            } else if (state.m2qa3.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            if (stData.ringFvVisible[i]) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            } else if (state.m2qa3.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            }
          }
        }
        // Outer tangent contour generators on FV & TV
        if (isVis('tv') && stData.tvTangents) {
          stData.tvTangents.forEach((ti) => {
            const pt = toThreeVec(ring[ti]);
            g.add(createSolidLine(new THREE.Vector3(pO.x, 0.015, pO.z), new THREE.Vector3(pt.x, 0.015, pt.z), 0x059669));
          });
        }
        if (isVis('fv') && stData.fvTangents) {
          stData.fvTangents.forEach((ti) => {
            const pt = toThreeVec(ring[ti]);
            g.add(createSolidLine(new THREE.Vector3(pO.x, pO.y, 0.015), new THREE.Vector3(pt.x, pt.y, 0.015), 0x0284c7));
          });
        }
        if (isVis('projectors')) {
          g.add(createDashedLine(pO, new THREE.Vector3(pO.x, 0.015, pO.z), 0x94a3b8));
          g.add(createDashedLine(pO, new THREE.Vector3(pO.x, pO.y, 0.015), 0x94a3b8));
          g.add(createDashedLine(pA, new THREE.Vector3(pA.x, pA.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 4: PENTAGONAL PYRAMID (30mm, 65mm, AXIS θ=30°, TV β=35°)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa4_pent_axis') {
      const sol = solveModule2QA4(state.m2qa4);
      const activeSt = Math.min(state.m2qa4.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const avgX =
        stData.vertices.reduce((acc, v) => acc + v.x, 0) / stData.vertices.length;
      const shiftedVerts = stData.vertices.map((v) => ({ x: v.x - avgX, y: v.y, z: v.z }));
      const shiftedCenter = {
        x: stData.baseCenter.x - avgX,
        y: stData.baseCenter.y,
        z: stData.baseCenter.z,
      };

      addPolyMeshWithEdges(shiftedVerts, sol.faces, secondarySolidMat);

      // Highlight axis o2 -> o1
      const pO1 = toThreeVec(shiftedVerts[5]);
      const pO2 = toThreeVec(shiftedCenter);
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
        g.add(createCylinderSegment(pO2, pO1, 0.036, axMat));
      }

      // Labels for corners a..e and apex o1
      sol.labels.forEach((lblText, idx) => {
        const pv = toThreeVec(shiftedVerts[idx]);
        const isApex = idx === 5;
        const isCornerA = idx === 0;
        g.add(createPointMarker(pv, isApex || isCornerA ? 0xd97706 : 0x0f172a, isApex ? 0.095 : 0.068));
        const sp = createTextSprite(lblText, isApex ? '#B45309' : '#0F172A');
        sp.position.set(pv.x + 0.2, pv.y + 0.22, pv.z + 0.16);
        sp.scale.set(0.55, 0.3, 1);
        g.add(sp);
      });

      if (showProjectors) {
        sol.edges.forEach(([i, j], ei) => {
          const p1 = toThreeVec(shiftedVerts[i]);
          const p2 = toThreeVec(shiftedVerts[j]);
          if (isVis('tv')) {
            const tvVis = stData.tvVisible[ei];
            if (tvVis) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            } else if (state.m2qa4.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, 0.015, p1.z), new THREE.Vector3(p2.x, 0.015, p2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const fvVis = stData.fvVisible[ei];
            if (fvVis) {
              g.add(createSolidLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            } else if (state.m2qa4.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(p1.x, p1.y, 0.015), new THREE.Vector3(p2.x, p2.y, 0.015), 0x0284c7));
            }
          }
        });
        if (isVis('projectors')) {
          const pA = toThreeVec(shiftedVerts[0]);
          g.add(createDashedLine(pO1, new THREE.Vector3(pO1.x, 0.015, pO1.z), 0x94a3b8));
          g.add(createDashedLine(pO1, new THREE.Vector3(pO1.x, pO1.y, 0.015), 0x94a3b8));
          g.add(createDashedLine(pA, new THREE.Vector3(pA.x, pA.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 5: PENTAGONAL PRISM (30mm, 70mm, FACE 45° HP, EDGE 30° VP)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa5_pent_prism') {
      const sol = solveModule2QA5(state.m2qa5);
      const activeSt = Math.min(state.m2qa5.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const avgX =
        stData.vertices.reduce((acc, v) => acc + v.x, 0) / stData.vertices.length;
      const shiftedVerts = stData.vertices.map((v) => ({ x: v.x - avgX, y: v.y, z: v.z }));
      const shiftedBot = {
        x: stData.bottomCenter.x - avgX,
        y: stData.bottomCenter.y,
        z: stData.bottomCenter.z,
      };
      const shiftedTop = {
        x: stData.topCenter.x - avgX,
        y: stData.topCenter.y,
        z: stData.topCenter.z,
      };

      addPolyMeshWithEdges(shiftedVerts, sol.faces, secondarySolidMat);

      // Highlight resting base edge 1–2 on HP
      const p1 = toThreeVec(shiftedVerts[0]);
      const p2 = toThreeVec(shiftedVerts[1]);
      const edgeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
      g.add(createCylinderSegment(p1, p2, 0.045, edgeMat));

      // Axis o2 -> o1
      if (isVis('axis')) {
        g.add(createDashedLine(toThreeVec(shiftedBot), toThreeVec(shiftedTop), 0xd97706));
      }

      // Labels for 1..5 and a..e
      const allLabels = [...sol.bottomLabels, ...sol.topLabels];
      allLabels.forEach((lblText, idx) => {
        const pv = toThreeVec(shiftedVerts[idx]);
        const isRest = idx === 0 || idx === 1;
        g.add(createPointMarker(pv, isRest ? 0xd97706 : 0x0f172a, isRest ? 0.072 : 0.055));
        const sp = createTextSprite(lblText, isRest ? '#B45309' : '#0F172A');
        sp.position.set(pv.x + 0.16, pv.y + 0.2, pv.z + 0.14);
        sp.scale.set(0.46, 0.26, 1);
        g.add(sp);
      });

      if (showProjectors) {
        sol.edges.forEach(([i, j], ei) => {
          const v1 = toThreeVec(shiftedVerts[i]);
          const v2 = toThreeVec(shiftedVerts[j]);
          if (isVis('tv')) {
            const tvVis = stData.tvVisible[ei];
            if (tvVis) {
              g.add(createSolidLine(new THREE.Vector3(v1.x, 0.015, v1.z), new THREE.Vector3(v2.x, 0.015, v2.z), 0x059669));
            } else if (state.m2qa5.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(v1.x, 0.015, v1.z), new THREE.Vector3(v2.x, 0.015, v2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const fvVis = stData.fvVisible[ei];
            if (fvVis) {
              g.add(createSolidLine(new THREE.Vector3(v1.x, v1.y, 0.015), new THREE.Vector3(v2.x, v2.y, 0.015), 0x0284c7));
            } else if (state.m2qa5.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(v1.x, v1.y, 0.015), new THREE.Vector3(v2.x, v2.y, 0.015), 0x0284c7));
            }
          }
        });
        if (isVis('projectors')) {
          g.add(createDashedLine(p1, new THREE.Vector3(p1.x, p1.y, 0.015), 0x94a3b8));
          g.add(createDashedLine(p2, new THREE.Vector3(p2.x, p2.y, 0.015), 0x94a3b8));
          const pTop = toThreeVec(shiftedVerts[8]); // d
          g.add(createDashedLine(pTop, new THREE.Vector3(pTop.x, 0.015, pTop.z), 0x94a3b8));
          g.add(createDashedLine(pTop, new THREE.Vector3(pTop.x, pTop.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 6: HEXAGONAL PRISM (20mm, 40mm, AXIS 30° HP & 45° VP)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa6_hex_prism') {
      const sol = solveModule2QA6(state.m2qa6);
      const activeSt = Math.min(state.m2qa6.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const avgX =
        stData.vertices.reduce((acc, v) => acc + v.x, 0) / stData.vertices.length;
      const shiftedVerts = stData.vertices.map((v) => ({ x: v.x - avgX, y: v.y, z: v.z }));
      const shiftedBot = {
        x: stData.bottomCenter.x - avgX,
        y: stData.bottomCenter.y,
        z: stData.bottomCenter.z,
      };
      const shiftedTop = {
        x: stData.topCenter.x - avgX,
        y: stData.topCenter.y,
        z: stData.topCenter.z,
      };

      addPolyMeshWithEdges(shiftedVerts, sol.faces, secondarySolidMat);

      // Highlight resting base edge 1–2 on HP
      const p1 = toThreeVec(shiftedVerts[0]);
      const p2 = toThreeVec(shiftedVerts[1]);
      const edgeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
      g.add(createCylinderSegment(p1, p2, 0.042, edgeMat));

      // Axis o2 -> o1
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        g.add(createCylinderSegment(toThreeVec(shiftedBot), toThreeVec(shiftedTop), 0.025, axMat));
      }

      // Labels for 1..6 and a..f
      const allLabels = [...sol.bottomLabels, ...sol.topLabels];
      allLabels.forEach((lblText, idx) => {
        const pv = toThreeVec(shiftedVerts[idx]);
        const isRest = idx === 0 || idx === 1;
        g.add(createPointMarker(pv, isRest ? 0xd97706 : 0x0f172a, isRest ? 0.068 : 0.05));
        const sp = createTextSprite(lblText, isRest ? '#B45309' : '#0F172A');
        sp.position.set(pv.x + 0.14, pv.y + 0.18, pv.z + 0.12);
        sp.scale.set(0.42, 0.24, 1);
        g.add(sp);
      });

      if (showProjectors) {
        sol.edges.forEach(([i, j], ei) => {
          const v1 = toThreeVec(shiftedVerts[i]);
          const v2 = toThreeVec(shiftedVerts[j]);
          if (isVis('tv')) {
            const tvVis = stData.tvVisible[ei];
            if (tvVis) {
              g.add(createSolidLine(new THREE.Vector3(v1.x, 0.015, v1.z), new THREE.Vector3(v2.x, 0.015, v2.z), 0x059669));
            } else if (state.m2qa6.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(v1.x, 0.015, v1.z), new THREE.Vector3(v2.x, 0.015, v2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const fvVis = stData.fvVisible[ei];
            if (fvVis) {
              g.add(createSolidLine(new THREE.Vector3(v1.x, v1.y, 0.015), new THREE.Vector3(v2.x, v2.y, 0.015), 0x0284c7));
            } else if (state.m2qa6.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(v1.x, v1.y, 0.015), new THREE.Vector3(v2.x, v2.y, 0.015), 0x0284c7));
            }
          }
        });
        if (isVis('projectors')) {
          g.add(createDashedLine(p1, new THREE.Vector3(p1.x, p1.y, 0.015), 0x94a3b8));
          g.add(createDashedLine(p2, new THREE.Vector3(p2.x, p2.y, 0.015), 0x94a3b8));
          const pTop = toThreeVec(shiftedVerts[10]); // e
          g.add(createDashedLine(pTop, new THREE.Vector3(pTop.x, 0.015, pTop.z), 0x94a3b8));
          g.add(createDashedLine(pTop, new THREE.Vector3(pTop.x, pTop.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 7: CYLINDER (Ø40mm, 60mm, AXIS 30° HP & 30° VP)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa7_cylinder') {
      const sol = solveModule2QA7(state.m2qa7);
      const activeSt = Math.min(state.m2qa7.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const nR = stData.botRing.length;
      const avgX =
        (stData.botCenter.x + stData.topCenter.x) * 0.5;
      const shiftV = (v: Vec3) => ({ x: v.x - avgX, y: v.y, z: v.z });
      const sBotRing = stData.botRing.map(shiftV);
      const sTopRing = stData.topRing.map(shiftV);
      const sBotBase = stData.botBasePoints.map(shiftV);
      const sTopBase = stData.topBasePoints.map(shiftV);
      const sBotC = shiftV(stData.botCenter);
      const sTopC = shiftV(stData.topCenter);

      // Build smooth 36-segment cylinder mesh (bottom cap, top cap, side quads)
      const cylVerts = [...sBotRing, ...sTopRing, sBotC, sTopC];
      const botCIdx = nR * 2;
      const topCIdx = nR * 2 + 1;
      const cylFaces: number[][] = [];
      for (let i = 0; i < nR; i++) {
        const nxt = (i + 1) % nR;
        cylFaces.push([botCIdx, nxt, i]); // bottom cap
        cylFaces.push([topCIdx, nR + i, nR + nxt]); // top cap
        cylFaces.push([i, nxt, nR + nxt, nR + i]); // side quad
      }
      const posArr: number[] = [];
      cylFaces.forEach((f) => {
        for (let k = 1; k < f.length - 1; k++) {
          const a = toThreeVec(cylVerts[f[0]]);
          const b = toThreeVec(cylVerts[f[k]]);
          const c = toThreeVec(cylVerts[f[k + 1]]);
          posArr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        }
      });
      const cylGeom = new THREE.BufferGeometry();
      cylGeom.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      cylGeom.computeVertexNormals();
      g.add(new THREE.Mesh(cylGeom, secondarySolidMat));

      // Crisp rim edge loops on bottom and top circles
      for (let i = 0; i < nR; i++) {
        const nxt = (i + 1) % nR;
        g.add(createSolidLine(toThreeVec(sBotRing[i]), toThreeVec(sBotRing[nxt]), 0x1e293b));
        g.add(createSolidLine(toThreeVec(sTopRing[i]), toThreeVec(sTopRing[nxt]), 0x1e293b));
      }

      // Highlight resting point 1 on HP
      const p1 = toThreeVec(sBotBase[0]);
      g.add(createPointMarker(p1, 0xd97706, 0.085));

      // Optional 8 generators
      if (state.m2qa7.showGenerators && isVis('generators')) {
        for (let i = 0; i < 8; i++) {
          g.add(createDashedLine(toThreeVec(sBotBase[i]), toThreeVec(sTopBase[i]), 0x64748b));
        }
      }

      // Axis o2 -> o1
      const axA = toThreeVec(sBotC);
      const axB = toThreeVec(sTopC);
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        g.add(createCylinderSegment(axA, axB, 0.024, axMat));
        const spO1 = createTextSprite('o₁', '#B45309');
        spO1.position.set(axB.x + 0.14, axB.y + 0.2, axB.z + 0.12);
        spO1.scale.set(0.42, 0.24, 1);
        g.add(spO1);
        const spO2 = createTextSprite('o₂', '#B45309');
        spO2.position.set(axA.x - 0.14, axA.y + 0.2, axA.z + 0.12);
        spO2.scale.set(0.42, 0.24, 1);
        g.add(spO2);
      }

      // Key cardinal labels (1, 3, 5, 7 and a, c, e, g)
      [0, 2, 4, 6].forEach((idx) => {
        const pb = toThreeVec(sBotBase[idx]);
        const pt = toThreeVec(sTopBase[idx]);
        g.add(createPointMarker(pb, idx === 0 ? 0xd97706 : 0x0f172a, idx === 0 ? 0.07 : 0.045));
        g.add(createPointMarker(pt, 0x0f172a, 0.045));
        const spB = createTextSprite(sol.bottomLabels[idx], idx === 0 ? '#B45309' : '#0F172A');
        spB.position.set(pb.x + 0.15, pb.y + 0.15, pb.z + 0.12);
        spB.scale.set(0.4, 0.22, 1);
        g.add(spB);
        const spT = createTextSprite(sol.topLabels[idx], '#0F172A');
        spT.position.set(pt.x + 0.15, pt.y + 0.18, pt.z + 0.12);
        spT.scale.set(0.4, 0.22, 1);
        g.add(spT);
      });

      if (showProjectors) {
        // Projected ellipses on HP (TV) and VP (FV)
        for (let i = 0; i < nR; i++) {
          const nxt = (i + 1) % nR;
          const b0 = toThreeVec(sBotRing[i]);
          const b1 = toThreeVec(sBotRing[nxt]);
          const t0 = toThreeVec(sTopRing[i]);
          const t1 = toThreeVec(sTopRing[nxt]);
          if (isVis('tv')) {
            if (stData.botRingTvVis[i]) {
              g.add(createSolidLine(new THREE.Vector3(b0.x, 0.015, b0.z), new THREE.Vector3(b1.x, 0.015, b1.z), 0x059669));
            } else if (state.m2qa7.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(b0.x, 0.015, b0.z), new THREE.Vector3(b1.x, 0.015, b1.z), 0x059669));
            }
            if (stData.topRingTvVis[i]) {
              g.add(createSolidLine(new THREE.Vector3(t0.x, 0.015, t0.z), new THREE.Vector3(t1.x, 0.015, t1.z), 0x059669));
            } else if (state.m2qa7.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(t0.x, 0.015, t0.z), new THREE.Vector3(t1.x, 0.015, t1.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            if (stData.botRingFvVis[i]) {
              g.add(createSolidLine(new THREE.Vector3(b0.x, b0.y, 0.015), new THREE.Vector3(b1.x, b1.y, 0.015), 0x0284c7));
            } else if (state.m2qa7.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(b0.x, b0.y, 0.015), new THREE.Vector3(b1.x, b1.y, 0.015), 0x0284c7));
            }
            if (stData.topRingFvVis[i]) {
              g.add(createSolidLine(new THREE.Vector3(t0.x, t0.y, 0.015), new THREE.Vector3(t1.x, t1.y, 0.015), 0x0284c7));
            } else if (state.m2qa7.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(t0.x, t0.y, 0.015), new THREE.Vector3(t1.x, t1.y, 0.015), 0x0284c7));
            }
          }
        }
        // Outer tangent contour generators
        if (isVis('tv') && stData.tvTangents) {
          stData.tvTangents.forEach((ti) => {
            const b = toThreeVec(sBotRing[ti]);
            const t = toThreeVec(sTopRing[ti]);
            g.add(createSolidLine(new THREE.Vector3(b.x, 0.015, b.z), new THREE.Vector3(t.x, 0.015, t.z), 0x059669));
          });
        }
        if (isVis('fv') && stData.fvTangents) {
          stData.fvTangents.forEach((ti) => {
            const b = toThreeVec(sBotRing[ti]);
            const t = toThreeVec(sTopRing[ti]);
            g.add(createSolidLine(new THREE.Vector3(b.x, b.y, 0.015), new THREE.Vector3(t.x, t.y, 0.015), 0x0284c7));
          });
        }
        if (isVis('projectors')) {
          g.add(createDashedLine(p1, new THREE.Vector3(p1.x, p1.y, 0.015), 0x94a3b8));
          const pE = toThreeVec(sTopBase[4]); // highest point e
          g.add(createDashedLine(pE, new THREE.Vector3(pE.x, 0.015, pE.z), 0x94a3b8));
          g.add(createDashedLine(pE, new THREE.Vector3(pE.x, pE.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 2 QUESTION 8: RECTANGULAR PRISM RESTING ON VP (25×35mm, H=50mm)
    // =========================================================================
    else if (state.activeSimId === 'm2_qa8_rect_prism_vp') {
      const sol = solveModule2QA8(state.m2qa8);
      const activeSt = Math.min(state.m2qa8.stage, Math.max(1, Math.min(3, activeStep))) as 1 | 2 | 3;
      const stData =
        activeSt === 1 ? sol.stage1 : activeSt === 2 ? sol.stage2 : sol.stage3;
      const avgX =
        stData.vertices.reduce((acc, v) => acc + v.x, 0) / stData.vertices.length;
      const shiftedVerts = stData.vertices.map((v) => ({ x: v.x - avgX, y: v.y, z: v.z }));
      const shiftedBot = {
        x: stData.bottomCenter.x - avgX,
        y: stData.bottomCenter.y,
        z: stData.bottomCenter.z,
      };
      const shiftedTop = {
        x: stData.topCenter.x - avgX,
        y: stData.topCenter.y,
        z: stData.topCenter.z,
      };

      addPolyMeshWithEdges(shiftedVerts, sol.faces, secondarySolidMat);

      // Highlight resting longer base edge 1–4 on VP
      const p1 = toThreeVec(shiftedVerts[0]);
      const p4 = toThreeVec(shiftedVerts[3]);
      const restEdgeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.4 });
      g.add(createCylinderSegment(p1, p4, 0.044, restEdgeMat));

      // Axis o2 -> o1
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        g.add(createCylinderSegment(toThreeVec(shiftedBot), toThreeVec(shiftedTop), 0.025, axMat));
      }

      // Labels for 1..4 (VP base) and a..d (front end face)
      const allLabels = [...sol.bottomLabels, ...sol.topLabels];
      allLabels.forEach((lblText, idx) => {
        const pv = toThreeVec(shiftedVerts[idx]);
        const isRest = idx === 0 || idx === 3;
        g.add(createPointMarker(pv, isRest ? 0xd97706 : 0x0f172a, isRest ? 0.068 : 0.05));
        const sp = createTextSprite(lblText, isRest ? '#B45309' : '#0F172A');
        sp.position.set(pv.x + 0.14, pv.y + 0.18, pv.z + 0.12);
        sp.scale.set(0.42, 0.24, 1);
        g.add(sp);
      });

      if (showProjectors) {
        sol.edges.forEach(([i, j], ei) => {
          const v1 = toThreeVec(shiftedVerts[i]);
          const v2 = toThreeVec(shiftedVerts[j]);
          if (isVis('tv')) {
            const tvVis = stData.tvVisible[ei];
            if (tvVis) {
              g.add(createSolidLine(new THREE.Vector3(v1.x, 0.015, v1.z), new THREE.Vector3(v2.x, 0.015, v2.z), 0x059669));
            } else if (state.m2qa8.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(v1.x, 0.015, v1.z), new THREE.Vector3(v2.x, 0.015, v2.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const fvVis = stData.fvVisible[ei];
            if (fvVis) {
              g.add(createSolidLine(new THREE.Vector3(v1.x, v1.y, 0.015), new THREE.Vector3(v2.x, v2.y, 0.015), 0x0284c7));
            } else if (state.m2qa8.showHidden && isVis('hidden')) {
              g.add(createDashedLine(new THREE.Vector3(v1.x, v1.y, 0.015), new THREE.Vector3(v2.x, v2.y, 0.015), 0x0284c7));
            }
          }
        });
        if (isVis('projectors')) {
          g.add(createDashedLine(p1, new THREE.Vector3(p1.x, 0.015, p1.z), 0x94a3b8));
          g.add(createDashedLine(p4, new THREE.Vector3(p4.x, 0.015, p4.z), 0x94a3b8));
          const pC = toThreeVec(shiftedVerts[6]); // c
          g.add(createDashedLine(pC, new THREE.Vector3(pC.x, 0.015, pC.z), 0x94a3b8));
          g.add(createDashedLine(pC, new THREE.Vector3(pC.x, pC.y, 0.015), 0x94a3b8));
        }
      }
    }

    // =========================================================================
    // MODULE 3 CONCEPT 1: 4 TYPES OF CUTTING PLANES (HSP, VSP, AIP, AVP)
    // =========================================================================
    else if (state.activeSimId === 'm3_c1_cutting_planes') {
      const sol = solveModule3CuttingPlanes(state.m3c1);

      const addPolyList = (polys: Vec3[][], mat: THREE.Material, drawEdges: boolean, edgeHex = 0x1e293b) => {
        const pos: number[] = [];
        polys.forEach((poly) => {
          if (poly.length < 3) return;
          for (let k = 1; k < poly.length - 1; k++) {
            const a = toThreeVec(poly[0]);
            const b = toThreeVec(poly[k]);
            const c = toThreeVec(poly[k + 1]);
            pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          }
          if (drawEdges) {
            for (let i = 0; i < poly.length; i++) {
              const pA = toThreeVec(poly[i]);
              const pB = toThreeVec(poly[(i + 1) % poly.length]);
              g.add(createSolidLine(pA, pB, edgeHex));
            }
          }
        });
        if (pos.length > 0) {
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geom.computeVertexNormals();
          g.add(new THREE.Mesh(geom, mat));
        }
      };

      // Retained solid half
      addPolyList(sol.retainedPolys, primarySolidMat, state.m3c1.solid !== 'cylinder', 0x0f172a);

      // Removed ghost half
      if (state.m3c1.showRemoved && sol.removedPolys.length > 0) {
        const liftOffset = explodeCut
          ? new THREE.Vector3(sol.planeNormal.x * 0.45, sol.planeNormal.y * 0.45, sol.planeNormal.z * 0.45)
          : new THREE.Vector3(0, 0, 0);
        const offsetPolys = sol.removedPolys.map((poly) =>
          poly.map((v) => ({
            x: v.x + liftOffset.x / SCALE,
            y: v.y + liftOffset.y / SCALE,
            z: v.z + liftOffset.z / SCALE,
          }))
        );
        addPolyList(offsetPolys, ghostCapMat, false);
      }

      // Coral-red section cut cap
      if (sol.sectionPolygon3D.length >= 3) {
        addPolyList([sol.sectionPolygon3D], sectionCapMat, true, 0xdc2626);
      }

      // Translucent cutting plane sheet + bold trace line on VP (VT) or HP (HT)
      if (isVis('sectionPlane')) {
        const u = sol.planeU;
        const v = sol.planeV;
        const p0 = sol.planePoint;
        const halfU = 38;
        const halfV = 34;
        const corners = [
          { x: p0.x - u.x * halfU - v.x * halfV, y: p0.y - u.y * halfU - v.y * halfV, z: p0.z - u.z * halfU - v.z * halfV },
          { x: p0.x + u.x * halfU - v.x * halfV, y: p0.y + u.y * halfU - v.y * halfV, z: p0.z + u.z * halfU - v.z * halfV },
          { x: p0.x + u.x * halfU + v.x * halfV, y: p0.y + u.y * halfU + v.y * halfV, z: p0.z + u.z * halfU + v.z * halfV },
          { x: p0.x - u.x * halfU + v.x * halfV, y: p0.y - u.y * halfU + v.y * halfV, z: p0.z - u.z * halfU + v.z * halfV },
        ];
        const cutMat = new THREE.MeshPhysicalMaterial({
          color: 0xf87171,
          roughness: 0.4,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        addPolyList([corners], cutMat, true, 0xdc2626);

        // Bold trace line VT (on VP, z=0) or HT (on HP, y=0)
        const traceMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
        if (sol.traceView === 'FV') {
          const tA = toThreeVec({ x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: 0.4 });
          const tB = toThreeVec({ x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: 0.4 });
          g.add(createCylinderSegment(tA, tB, 0.032, traceMat));
          const lbl = createTextSprite('VT', '#DC2626');
          lbl.position.set(tB.x + 0.18, tB.y + 0.14, 0.12);
          lbl.scale.set(0.45, 0.25, 1);
          g.add(lbl);
        } else {
          const tA = toThreeVec({ x: p0.x - u.x * halfU, y: 0.4, z: p0.z - u.z * halfU });
          const tB = toThreeVec({ x: p0.x + u.x * halfU, y: 0.4, z: p0.z + u.z * halfU });
          g.add(createCylinderSegment(tA, tB, 0.032, traceMat));
          const lbl = createTextSprite('HT', '#DC2626');
          lbl.position.set(tB.x + 0.18, 0.18, tB.z + 0.12);
          lbl.scale.set(0.45, 0.25, 1);
          g.add(lbl);
        }
      }

      // Projected Front View & Top View silhouettes & section polygon on VP / HP
      if (showProjectors) {
        sol.solidEdges.forEach(([i, j]) => {
          const a = toThreeVec(sol.solidVertices[i]);
          const b = toThreeVec(sol.solidVertices[j]);
          if (isVis('fv')) {
            g.add(createSolidLine(new THREE.Vector3(a.x, a.y, 0.015), new THREE.Vector3(b.x, b.y, 0.015), 0x0284c7));
          }
          if (isVis('tv')) {
            g.add(createSolidLine(new THREE.Vector3(a.x, 0.015, a.z), new THREE.Vector3(b.x, 0.015, b.z), 0x059669));
          }
        });
        if (sol.sectionPolygon3D.length >= 3) {
          for (let i = 0; i < sol.sectionPolygon3D.length; i++) {
            const pA = toThreeVec(sol.sectionPolygon3D[i]);
            const pB = toThreeVec(sol.sectionPolygon3D[(i + 1) % sol.sectionPolygon3D.length]);
            if (isVis('tv')) {
              g.add(createSolidLine(new THREE.Vector3(pA.x, 0.022, pA.z), new THREE.Vector3(pB.x, 0.022, pB.z), 0xdc2626));
            }
            if (isVis('fv')) {
              g.add(createSolidLine(new THREE.Vector3(pA.x, pA.y, 0.022), new THREE.Vector3(pB.x, pB.y, 0.022), 0xdc2626));
            }
            if (isVis('projectors') && i % 2 === 0) {
              g.add(createDashedLine(pA, new THREE.Vector3(pA.x, 0.015, pA.z), 0x94a3b8));
              g.add(createDashedLine(pA, new THREE.Vector3(pA.x, pA.y, 0.015), 0x94a3b8));
            }
          }
        }
      }
    }

    // =========================================================================
    // =========================================================================
    // MODULE 3 QUESTION 1: SQUARE PRISM SECTION (40×90, 30° VP, CUT 60° HP)
    // =========================================================================
    else if (state.activeSimId === 'm3_qa1_sq_prism_sec') {
      const sol = solveModule3QA1(state.m3qa1);
      const addPolyList = (polys: Vec3[][], mat: THREE.Material, drawEdges: boolean, edgeHex = 0x1e293b) => {
        const pos: number[] = [];
        polys.forEach((poly) => {
          if (poly.length < 3) return;
          for (let k = 1; k < poly.length - 1; k++) {
            const a = toThreeVec(poly[0]);
            const b = toThreeVec(poly[k]);
            const c = toThreeVec(poly[k + 1]);
            pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          }
          if (drawEdges) {
            for (let i = 0; i < poly.length; i++) {
              g.add(createSolidLine(toThreeVec(poly[i]), toThreeVec(poly[(i + 1) % poly.length]), edgeHex));
            }
          }
        });
        if (pos.length > 0) {
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geom.computeVertexNormals();
          g.add(new THREE.Mesh(geom, mat));
        }
      };

      addPolyList(sol.retainedPolys, primarySolidMat, true, 0x0f172a);

      if (state.m3qa1.showRemoved && sol.removedPolys.length > 0) {
        const lift = explodeCut ? 0.55 : 0;
        const offsetPolys = sol.removedPolys.map((poly) =>
          poly.map((v) => ({
            x: v.x + (sol.planeNormal.x * lift) / SCALE,
            y: v.y + (sol.planeNormal.y * lift) / SCALE,
            z: v.z + (sol.planeNormal.z * lift) / SCALE,
          }))
        );
        addPolyList(offsetPolys, ghostCapMat, false);
      }

      if (sol.sectionPolygon3D.length >= 3) {
        addPolyList([sol.sectionPolygon3D], sectionCapMat, true, 0xdc2626);
      }

      // Axis line
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        g.add(
          createCylinderSegment(
            toThreeVec({ x: 0, y: 0, z: sol.zCenter }),
            toThreeVec({ x: 0, y: state.m3qa1.axisHeight, z: sol.zCenter }),
            0.022,
            axMat
          )
        );
        g.add(createPointMarker(toThreeVec(sol.planePoint), 0xdc2626, 0.068));
      }

      // Translucent AIP cutting plane sheet + VT trace on VP
      if (isVis('sectionPlane')) {
        const u = sol.planeU;
        const p0 = sol.planePoint;
        const halfU = 56;
        const halfZ = 38;
        const corners = [
          { x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: p0.z - halfZ },
          { x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: p0.z - halfZ },
          { x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: p0.z + halfZ },
          { x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: p0.z + halfZ },
        ];
        const cutMat = new THREE.MeshPhysicalMaterial({
          color: 0xf87171,
          roughness: 0.4,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        addPolyList([corners], cutMat, true, 0xdc2626);

        const traceMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
        const tA = toThreeVec({ x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: 0.4 });
        const tB = toThreeVec({ x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: 0.4 });
        g.add(createCylinderSegment(tA, tB, 0.032, traceMat));
        const vtLbl = createTextSprite('VT', '#DC2626');
        vtLbl.position.set(tB.x + 0.2, tB.y + 0.14, 0.12);
        vtLbl.scale.set(0.45, 0.25, 1);
        g.add(vtLbl);
      }

      // Labels for cut points 1..n
      sol.cutPoints.forEach((cp) => {
        const pv = toThreeVec(cp.p);
        g.add(createPointMarker(pv, 0xdc2626, 0.055));
        const sp = createTextSprite(cp.label, '#991B1B');
        sp.position.set(pv.x + 0.14, pv.y + 0.16, pv.z + 0.12);
        sp.scale.set(0.38, 0.22, 1);
        g.add(sp);
      });

      if (showProjectors) {
        sol.edges.forEach(([i, j]) => {
          const a = toThreeVec(sol.vertices[i]);
          const b = toThreeVec(sol.vertices[j]);
          if (isVis('fv')) {
            g.add(createSolidLine(new THREE.Vector3(a.x, a.y, 0.015), new THREE.Vector3(b.x, b.y, 0.015), 0x0284c7));
          }
          if (isVis('tv')) {
            g.add(createSolidLine(new THREE.Vector3(a.x, 0.015, a.z), new THREE.Vector3(b.x, 0.015, b.z), 0x059669));
          }
        });
        sol.cutPoints.forEach((cp) => {
          const pv = toThreeVec(cp.p);
          if (isVis('projectors')) {
            g.add(createDashedLine(pv, new THREE.Vector3(pv.x, 0.015, pv.z), 0x94a3b8));
            g.add(createDashedLine(pv, new THREE.Vector3(pv.x, pv.y, 0.015), 0x94a3b8));
          }
        });
        for (let i = 0; i < sol.sectionPolygon3D.length; i++) {
          const a = toThreeVec(sol.sectionPolygon3D[i]);
          const b = toThreeVec(sol.sectionPolygon3D[(i + 1) % sol.sectionPolygon3D.length]);
          if (isVis('tv')) {
            g.add(createSolidLine(new THREE.Vector3(a.x, 0.022, a.z), new THREE.Vector3(b.x, 0.022, b.z), 0xdc2626));
          }
        }
      }
    }

    // =========================================================================
    // MODULE 3 CONCEPT 2: CONDITION OF BASE (PENTAGON 4 & HEXAGON 2 TYPES)
    // =========================================================================
    else if (state.activeSimId === 'm3_c2_base_conditions') {
      const sol = solveModule3BaseConditions(state.m3c2);
      const N = sol.basePts.length;
      const addPolyList = (polys: Vec3[][], mat: THREE.Material, drawEdges: boolean, edgeHex = 0x0f172a) => {
        const pos: number[] = [];
        polys.forEach((poly) => {
          if (poly.length < 3) return;
          for (let k = 1; k < poly.length - 1; k++) {
            const a = toThreeVec(poly[0]);
            const b = toThreeVec(poly[k]);
            const c = toThreeVec(poly[k + 1]);
            pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          }
          if (drawEdges) {
            for (let i = 0; i < poly.length; i++) {
              g.add(createSolidLine(toThreeVec(poly[i]), toThreeVec(poly[(i + 1) % poly.length]), edgeHex));
            }
          }
        });
        if (pos.length > 0) {
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geom.computeVertexNormals();
          g.add(new THREE.Mesh(geom, mat));
        }
      };

      // Highlighted base lamina on HP
      const baseMat = new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        roughness: 0.4,
        metalness: 0.05,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      });
      addPolyList([sol.basePts.map((v) => ({ x: v.x, y: 0.25, z: v.z }))], baseMat, true, 0x047857);

      // Optional translucent prism ghost above base
      if (state.m3c2.showPrismGhost) {
        const sidePolys: Vec3[][] = [];
        for (let i = 0; i < N; i++) {
          const nxt = (i + 1) % N;
          sidePolys.push([sol.basePts[i], sol.basePts[nxt], sol.topPts[nxt], sol.topPts[i]]);
        }
        sidePolys.push(sol.topPts);
        const ghostPrismMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: 0.35,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        addPolyList(sidePolys, ghostPrismMat, true, 0x0284c7);
      }

      // Highlighted key edge(s) parallel or perpendicular to VP
      if (isVis('highlightEdge')) {
        const edgeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 });
        sol.highlightEdges.forEach(([i, j]) => {
          const a = toThreeVec({ x: sol.basePts[i].x, y: 0.45, z: sol.basePts[i].z });
          const b = toThreeVec({ x: sol.basePts[j].x, y: 0.45, z: sol.basePts[j].z });
          g.add(createCylinderSegment(a, b, 0.052, edgeMat));
          if (state.m3c2.showPrismGhost) {
            const ta = toThreeVec(sol.topPts[i]);
            const tb = toThreeVec(sol.topPts[j]);
            const faceMat = new THREE.MeshPhysicalMaterial({
              color: 0xf87171,
              roughness: 0.4,
              transparent: true,
              opacity: 0.28,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            addPolyList([[sol.basePts[i], sol.basePts[j], sol.topPts[j], sol.topPts[i]]], faceMat, false);
            g.add(createCylinderSegment(ta, tb, 0.036, edgeMat));
          }
        });
      }

      // Corner markers & labels on HP
      sol.basePts.forEach((pt, idx) => {
        const pv = toThreeVec({ x: pt.x, y: 0.35, z: pt.z });
        g.add(createPointMarker(pv, 0x047857, 0.048));
        const sp = createTextSprite(sol.labels[idx], '#065F46');
        sp.position.set(pv.x + (pt.x >= 0 ? 0.14 : -0.14), 0.2, pv.z + 0.1);
        sp.scale.set(0.36, 0.2, 1);
        g.add(sp);
      });

      // Axis line
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        g.add(
          createCylinderSegment(
            toThreeVec({ x: 0, y: 0, z: sol.zCenter }),
            toThreeVec({ x: 0, y: state.m3c2.axisHeight, z: sol.zCenter }),
            0.022,
            axMat
          )
        );
      }

      // Projection rays & FV/TV outlines
      if (showProjectors) {
        for (let i = 0; i < N; i++) {
          const nxt = (i + 1) % N;
          const bA = toThreeVec(sol.basePts[i]);
          const bB = toThreeVec(sol.basePts[nxt]);
          const tA = toThreeVec(sol.topPts[i]);
          const tB = toThreeVec(sol.topPts[nxt]);
          if (isVis('tv')) {
            g.add(createSolidLine(new THREE.Vector3(bA.x, 0.02, bA.z), new THREE.Vector3(bB.x, 0.02, bB.z), 0x059669));
          }
          if (isVis('fv')) {
            g.add(createSolidLine(new THREE.Vector3(bA.x, bA.y, 0.018), new THREE.Vector3(bB.x, bB.y, 0.018), 0x0284c7));
            g.add(createSolidLine(new THREE.Vector3(tA.x, tA.y, 0.018), new THREE.Vector3(tB.x, tB.y, 0.018), 0x0284c7));
            g.add(createSolidLine(new THREE.Vector3(bA.x, bA.y, 0.018), new THREE.Vector3(tA.x, tA.y, 0.018), 0x0284c7));
          }
          if (isVis('projectors')) {
            g.add(createDashedLine(tA, new THREE.Vector3(tA.x, tA.y, 0.018), 0x94a3b8));
            g.add(createDashedLine(bA, new THREE.Vector3(bA.x, bA.y, 0.018), 0x94a3b8));
          }
        }
      }
    }

    // =========================================================================
    // MODULE 3 QUESTIONS 2–11: UNIFIED AIP SECTION / DEVELOPMENT 3D VIEWPORT
    // =========================================================================
    else if (
      state.activeSimId === 'm3_qa2_pent_prism_sec' ||
      state.activeSimId === 'm3_qa3_hex_pyramid_sec' ||
      state.activeSimId === 'm3_qa4_hex_pyramid_sec_par' ||
      state.activeSimId === 'm3_qa5_cylinder_sec' ||
      state.activeSimId === 'm3_qa6_sq_prism_dev' ||
      state.activeSimId === 'm3_qa7_pent_prism_dev' ||
      state.activeSimId === 'm3_qa8_hex_prism_dev' ||
      state.activeSimId === 'm3_qa9_cyl_dev' ||
      state.activeSimId === 'm3_qa10_hex_pyr_dev' ||
      state.activeSimId === 'm3_qa11_cone_dev'
    ) {
      const sol =
        state.activeSimId === 'm3_qa2_pent_prism_sec'
          ? solveModule3QA2(state.m3qa2)
          : state.activeSimId === 'm3_qa3_hex_pyramid_sec'
          ? solveModule3QA3(state.m3qa3)
          : state.activeSimId === 'm3_qa4_hex_pyramid_sec_par'
          ? solveModule3QA4(state.m3qa4)
          : state.activeSimId === 'm3_qa5_cylinder_sec'
          ? solveModule3QA5(state.m3qa5)
          : state.activeSimId === 'm3_qa6_sq_prism_dev'
          ? solveModule3QA6(state.m3qa6)
          : state.activeSimId === 'm3_qa7_pent_prism_dev'
          ? solveModule3QA7(state.m3qa7)
          : state.activeSimId === 'm3_qa8_hex_prism_dev'
          ? solveModule3QA8(state.m3qa8)
          : state.activeSimId === 'm3_qa9_cyl_dev'
          ? solveModule3QA9(state.m3qa9)
          : state.activeSimId === 'm3_qa10_hex_pyr_dev'
          ? solveModule3QA10(state.m3qa10)
          : solveModule3QA11(state.m3qa11);
      const showRemoved =
        state.activeSimId === 'm3_qa2_pent_prism_sec'
          ? state.m3qa2.showRemoved
          : state.activeSimId === 'm3_qa3_hex_pyramid_sec'
          ? state.m3qa3.showRemoved
          : state.activeSimId === 'm3_qa4_hex_pyramid_sec_par'
          ? state.m3qa4.showRemoved
          : state.activeSimId === 'm3_qa5_cylinder_sec'
          ? state.m3qa5.showRemoved
          : state.activeSimId === 'm3_qa6_sq_prism_dev'
          ? state.m3qa6.showRemoved
          : state.activeSimId === 'm3_qa7_pent_prism_dev'
          ? state.m3qa7.showRemoved
          : state.activeSimId === 'm3_qa8_hex_prism_dev'
          ? state.m3qa8.showRemoved
          : state.activeSimId === 'm3_qa9_cyl_dev'
          ? state.m3qa9.showRemoved
          : state.activeSimId === 'm3_qa10_hex_pyr_dev'
          ? state.m3qa10.showRemoved
          : state.m3qa11.showRemoved;

      const addPolyList = (polys: Vec3[][], mat: THREE.Material, drawEdges: boolean, edgeHex = 0x1e293b) => {
        const pos: number[] = [];
        polys.forEach((poly) => {
          if (poly.length < 3) return;
          for (let k = 1; k < poly.length - 1; k++) {
            const a = toThreeVec(poly[0]);
            const b = toThreeVec(poly[k]);
            const c = toThreeVec(poly[k + 1]);
            pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          }
          if (drawEdges) {
            for (let i = 0; i < poly.length; i++) {
              g.add(createSolidLine(toThreeVec(poly[i]), toThreeVec(poly[(i + 1) % poly.length]), edgeHex));
            }
          }
        });
        if (pos.length > 0) {
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geom.computeVertexNormals();
          g.add(new THREE.Mesh(geom, mat));
        }
      };

      // Smooth solid facets (suppress noisy seam edges on curved 24-seg cylinder)
      addPolyList(sol.retainedPolys, primarySolidMat, !sol.isCircular, 0x0f172a);
      if (sol.isCircular) {
        // Draw clean 12 generators & bottom/top contour on retained portion
        sol.edges.forEach(([i, j]) => {
          const a = sol.vertices[i];
          const b = sol.vertices[j];
          const da = (a.x - sol.planePoint.x) * sol.planeNormal.x + (a.y - sol.planePoint.y) * sol.planeNormal.y;
          const db = (b.x - sol.planePoint.x) * sol.planeNormal.x + (b.y - sol.planePoint.y) * sol.planeNormal.y;
          if (da <= 0 && db <= 0) {
            g.add(createSolidLine(toThreeVec(a), toThreeVec(b), 0x0f172a));
          } else if (da <= 0 && db > 0) {
            const t = da / (da - db);
            const hit = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) };
            g.add(createSolidLine(toThreeVec(a), toThreeVec(hit), 0x0f172a));
          }
        });
      }

      if (showRemoved && sol.removedPolys.length > 0) {
        const lift = explodeCut ? 0.55 : 0;
        const offsetPolys = sol.removedPolys.map((poly) =>
          poly.map((v) => ({
            x: v.x + (sol.planeNormal.x * lift) / SCALE,
            y: v.y + (sol.planeNormal.y * lift) / SCALE,
            z: v.z + (sol.planeNormal.z * lift) / SCALE,
          }))
        );
        addPolyList(offsetPolys, ghostCapMat, false);
      }

      if (sol.sectionPolygon3D.length >= 3) {
        addPolyList([sol.sectionPolygon3D], sectionCapMat, true, 0xdc2626);
      }

      // Axis line
      if (isVis('axis')) {
        const axMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
        g.add(
          createCylinderSegment(
            toThreeVec({ x: 0, y: 0, z: sol.zCenter }),
            toThreeVec({ x: 0, y: sol.axisHeight, z: sol.zCenter }),
            0.022,
            axMat
          )
        );
        g.add(createPointMarker(toThreeVec(sol.planePoint), 0xdc2626, 0.068));
      }

      // Translucent AIP cutting plane sheet + VT trace on VP
      if (isVis('sectionPlane')) {
        const u = sol.planeU;
        const p0 = sol.planePoint;
        const halfU = 54;
        const halfZ = 40;
        const corners = [
          { x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: p0.z - halfZ },
          { x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: p0.z - halfZ },
          { x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: p0.z + halfZ },
          { x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: p0.z + halfZ },
        ];
        const cutMat = new THREE.MeshPhysicalMaterial({
          color: 0xf87171,
          roughness: 0.4,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        addPolyList([corners], cutMat, true, 0xdc2626);

        const traceMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
        const tA = toThreeVec({ x: p0.x - u.x * halfU, y: p0.y - u.y * halfU, z: 0.4 });
        const tB = toThreeVec({ x: p0.x + u.x * halfU, y: p0.y + u.y * halfU, z: 0.4 });
        g.add(createCylinderSegment(tA, tB, 0.032, traceMat));
        const vtLbl = createTextSprite('VT', '#DC2626');
        vtLbl.position.set(tB.x + 0.2, tB.y + 0.14, 0.12);
        vtLbl.scale.set(0.45, 0.25, 1);
        g.add(vtLbl);
      }

      // Cut point markers
      const labelStep = sol.cutPoints.length > 10 ? 3 : 1;
      sol.cutPoints.forEach((cp, idx) => {
        const pv = toThreeVec(cp.p);
        g.add(createPointMarker(pv, 0xdc2626, sol.isCircular ? 0.036 : 0.052));
        if (idx % labelStep === 0 && !sol.isCircular) {
          const sp = createTextSprite(cp.label, '#991B1B');
          sp.position.set(pv.x + 0.13, pv.y + 0.15, pv.z + 0.11);
          sp.scale.set(0.36, 0.2, 1);
          g.add(sp);
        }
      });

      if (showProjectors) {
        if (sol.isCircular) {
          for (let i = 0; i < sol.baseCount; i++) {
            const nxt = (i + 1) % sol.baseCount;
            const a = toThreeVec(sol.vertices[i]);
            const b = toThreeVec(sol.vertices[nxt]);
            if (isVis('tv')) {
              g.add(createSolidLine(new THREE.Vector3(a.x, 0.015, a.z), new THREE.Vector3(b.x, 0.015, b.z), 0x059669));
            }
          }
          if (isVis('fv')) {
            const r = sol.baseRadius * SCALE;
            const h = sol.axisHeight * SCALE;
            if (sol.solidKind === 'cone') {
              g.add(createSolidLine(new THREE.Vector3(-r, 0, 0.015), new THREE.Vector3(r, 0, 0.015), 0x0284c7));
              g.add(createSolidLine(new THREE.Vector3(-r, 0, 0.015), new THREE.Vector3(0, h, 0.015), 0x0284c7));
              g.add(createSolidLine(new THREE.Vector3(r, 0, 0.015), new THREE.Vector3(0, h, 0.015), 0x0284c7));
            } else {
              g.add(createSolidLine(new THREE.Vector3(-r, 0, 0.015), new THREE.Vector3(r, 0, 0.015), 0x0284c7));
              g.add(createSolidLine(new THREE.Vector3(-r, h, 0.015), new THREE.Vector3(r, h, 0.015), 0x0284c7));
              g.add(createSolidLine(new THREE.Vector3(-r, 0, 0.015), new THREE.Vector3(-r, h, 0.015), 0x0284c7));
              g.add(createSolidLine(new THREE.Vector3(r, 0, 0.015), new THREE.Vector3(r, h, 0.015), 0x0284c7));
            }
          }
        } else {
          sol.edges.forEach(([i, j]) => {
            const a = toThreeVec(sol.vertices[i]);
            const b = toThreeVec(sol.vertices[j]);
            if (isVis('fv')) {
              g.add(createSolidLine(new THREE.Vector3(a.x, a.y, 0.015), new THREE.Vector3(b.x, b.y, 0.015), 0x0284c7));
            }
            if (isVis('tv')) {
              g.add(createSolidLine(new THREE.Vector3(a.x, 0.015, a.z), new THREE.Vector3(b.x, 0.015, b.z), 0x059669));
            }
          });
        }
        if (isVis('projectors')) {
          sol.cutPoints.forEach((cp, idx) => {
            if (sol.isCircular && idx % 2 !== 0) return;
            const pv = toThreeVec(cp.p);
            g.add(createDashedLine(pv, new THREE.Vector3(pv.x, 0.015, pv.z), 0x94a3b8));
            g.add(createDashedLine(pv, new THREE.Vector3(pv.x, pv.y, 0.015), 0x94a3b8));
          });
        }
        for (let i = 0; i < sol.sectionPolygon3D.length; i++) {
          const a = toThreeVec(sol.sectionPolygon3D[i]);
          const b = toThreeVec(sol.sectionPolygon3D[(i + 1) % sol.sectionPolygon3D.length]);
          if (isVis('tv')) {
            g.add(createSolidLine(new THREE.Vector3(a.x, 0.022, a.z), new THREE.Vector3(b.x, 0.022, b.z), 0xdc2626));
          }
        }
      }
    }

    // =========================================================================
    // MODULE 4: ISOMETRIC PROJECTION & COMBINED SOLIDS (CONCEPT 1 + Q1–Q6)
    // =========================================================================
    else if (state.activeSimId.startsWith('m4_')) {
      const addIsoPart = (part: IsoSolidPart, s: number, offsetX = 0) => {
        const mat = new THREE.MeshPhysicalMaterial({
          color: part.threeColor,
          roughness: part.kind === 'sphere' || part.kind === 'hemisphere' ? 0.25 : 0.42,
          metalness: 0.08,
          clearcoat: part.kind === 'sphere' || part.kind === 'hemisphere' ? 0.45 : 0.15,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        });

        const y0 = part.y0 * s;
        const h = part.height * s;

        const addPolyMesh = (bot: Vec3[], top: Vec3[] | null, apex: Vec3 | null) => {
          const n = bot.length;
          const verts: Vec3[] = [...bot];
          const faces: number[][] = [];
          const edgePairs: [Vec3, Vec3][] = [];

          // Bottom face (triangulate fan)
          const botFace: number[] = [];
          for (let i = n - 1; i >= 0; i--) botFace.push(i);
          faces.push(botFace);

          for (let i = 0; i < n; i++) {
            edgePairs.push([bot[i], bot[(i + 1) % n]]);
          }

          if (top && top.length === n) {
            verts.push(...top);
            const topFace: number[] = [];
            for (let i = 0; i < n; i++) {
              const ni = (i + 1) % n;
              topFace.push(n + i);
              faces.push([i, ni, n + ni, n + i]);
              edgePairs.push([top[i], top[ni]]);
              edgePairs.push([bot[i], top[i]]);
            }
            faces.push(topFace);
          } else if (apex) {
            const apexIdx = n;
            verts.push(apex);
            for (let i = 0; i < n; i++) {
              const ni = (i + 1) % n;
              faces.push([i, ni, apexIdx]);
              edgePairs.push([bot[i], apex]);
            }
          }

          const geom = buildPolygonGeometry(verts, faces);
          const mesh = new THREE.Mesh(geom, mat);
          mesh.position.x = offsetX;
          g.add(mesh);

          const linePositions: number[] = [];
          edgePairs.forEach(([a, b]) => {
            linePositions.push(a.x + offsetX, a.y, a.z, b.x + offsetX, b.y, b.z);
          });
          const lineGeom = new THREE.BufferGeometry();
          lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
          g.add(new THREE.LineSegments(lineGeom, edgeMat));
        };

        if (part.kind === 'box' || part.kind === 'prism' || part.kind === 'frustum_poly') {
          const bPts = (part.botPts ?? []).map((p) => ({ x: p.x * s, y: y0, z: p.y * s }));
          const tPts = (part.topPts ?? part.botPts ?? []).map((p) => ({
            x: p.x * s,
            y: y0 + h,
            z: p.y * s,
          }));
          addPolyMesh(bPts, tPts, null);
        } else if (part.kind === 'pyramid') {
          const bPts = (part.botPts ?? []).map((p) => ({ x: p.x * s, y: y0, z: p.y * s }));
          addPolyMesh(bPts, null, { x: 0, y: y0 + h, z: 0 });
        } else if (part.kind === 'cylinder' || part.kind === 'frustum_cone') {
          const rBot = (part.rBot ?? 20) * s;
          const rTop = (part.rTop ?? part.rBot ?? 20) * s;
          const geom = new THREE.CylinderGeometry(rTop, rBot, h, 48);
          const mesh = new THREE.Mesh(geom, mat);
          mesh.position.set(offsetX, y0 + h / 2, 0);
          g.add(mesh);
          const ringMat = new THREE.LineBasicMaterial({ color: 0x0f172a });
          const addRing = (r: number, y: number) => {
            const pts: THREE.Vector3[] = [];
            for (let i = 0; i <= 48; i++) {
              const ang = (i / 48) * Math.PI * 2;
              pts.push(new THREE.Vector3(offsetX + r * Math.cos(ang), y, r * Math.sin(ang)));
            }
            g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
          };
          addRing(rBot, y0);
          addRing(rTop, y0 + h);
        } else if (part.kind === 'sphere') {
          const r = (part.rBot ?? 25) * s;
          const geom = new THREE.SphereGeometry(r, 40, 28);
          const mesh = new THREE.Mesh(geom, mat);
          mesh.position.set(offsetX, y0 + r, 0);
          g.add(mesh);
          const eqPts: THREE.Vector3[] = [];
          for (let i = 0; i <= 48; i++) {
            const ang = (i / 48) * Math.PI * 2;
            eqPts.push(new THREE.Vector3(offsetX + r * Math.cos(ang), y0 + r, r * Math.sin(ang)));
          }
          g.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(eqPts),
              new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45 })
            )
          );
        } else if (part.kind === 'hemisphere') {
          const r = (part.rBot ?? 20) * s;
          const domeGeom = new THREE.SphereGeometry(r, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2);
          const domeMesh = new THREE.Mesh(domeGeom, mat);
          domeMesh.position.set(offsetX, y0, 0);
          g.add(domeMesh);

          const capGeom = new THREE.CircleGeometry(r, 40);
          capGeom.rotateX(Math.PI / 2);
          const capMesh = new THREE.Mesh(capGeom, mat);
          capMesh.position.set(offsetX, y0, 0);
          g.add(capMesh);

          const ringPts: THREE.Vector3[] = [];
          for (let i = 0; i <= 48; i++) {
            const ang = (i / 48) * Math.PI * 2;
            ringPts.push(new THREE.Vector3(offsetX + r * Math.cos(ang), y0, r * Math.sin(ang)));
          }
          g.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(ringPts),
              new THREE.LineBasicMaterial({ color: 0x0f172a })
            )
          );
        }
      };

      const addAxes3D = (len: number, offsetX = 0) => {
        if (!isVis('axes')) return;
        const axisLen = len * SCALE;
        const mk = (to: THREE.Vector3, col: number) =>
          g.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(offsetX, 0, 0), to]),
              new THREE.LineBasicMaterial({ color: col })
            )
          );
        mk(new THREE.Vector3(offsetX + axisLen, 0, 0), 0x0284c7);
        mk(new THREE.Vector3(offsetX, axisLen, 0), 0xd97706);
        mk(new THREE.Vector3(offsetX, 0, axisLen), 0x059669);
      };

      if (state.activeSimId === 'm4_c1_isometric_concept') {
        const sol = solveModule4Concept1(state.m4c1);
        if (state.m4c1.compareMode === 'both') {
          if (isVis('isoView')) {
            addIsoPart(sol.parts[0], SCALE, -2.4);
            addAxes3D(state.m4c1.sampleSize * 1.1, -2.4);
          }
          if (isVis('isoProj')) {
            addIsoPart(sol.parts[0], SCALE * ISO_SCALE_FACTOR, 2.4);
            addAxes3D(state.m4c1.sampleSize * 0.9, 2.4);
          }
        } else {
          const s = state.m4c1.compareMode === 'projection' ? SCALE * ISO_SCALE_FACTOR : SCALE;
          addIsoPart(sol.parts[0], s, 0);
          addAxes3D(state.m4c1.sampleSize * 1.15, 0);
        }
      } else {
        const sol =
          state.activeSimId === 'm4_qa1_pent_prism_iso'
            ? solveModule4QA1(state.m4qa1)
            : state.activeSimId === 'm4_qa2_sphere_sq_plate'
              ? solveModule4QA2(state.m4qa2)
              : state.activeSimId === 'm4_qa3_sphere_frustum_cone'
                ? solveModule4QA3(state.m4qa3)
                : state.activeSimId === 'm4_qa4_hemi_hex_frustum'
                  ? solveModule4QA4(state.m4qa4)
                  : state.activeSimId === 'm4_qa5_sq_pyr_hex_slab'
                    ? solveModule4QA5(state.m4qa5)
                    : solveModule4QA6(state.m4qa6);

        const s = sol.scaleFactor * SCALE;
        sol.parts.forEach((part) => addIsoPart(part, s, 0));
        addAxes3D(Math.max(sol.boundingWidth, sol.boundingDepth) * 0.85 * sol.scaleFactor, 0);
        if (isVis('axis')) {
          g.add(
            createDashedLine(
              new THREE.Vector3(0, -0.2, 0),
              new THREE.Vector3(0, sol.totalHeight * s + 0.6, 0),
              0xd97706
            )
          );
        }
      }
    }

    ctx.requestRender();
  }, [state, activeStep, showProjectors, explodeCut, showPlanes]);

  return (
    <div className="relative w-full h-full bg-slate-100 overflow-hidden select-none">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-6 text-center">
          <div className="max-w-sm rounded-lg border border-slate-200 bg-white p-5">
            <p className="text-sm font-semibold text-slate-900">3D Viewport Unavailable</p>
            <p className="mt-1 text-xs text-slate-600">
              WebGL could not be initialized. Use the 2D Projections Sheet on the right.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Plane Legend */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white/95 px-3 py-1.5 text-xs text-slate-700 shadow-xs">
        <span className="font-medium text-slate-900">3D Projection Space</span>
        <span aria-hidden="true" className="text-slate-300">|</span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-sky-600" />
          VP (Front View)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-emerald-600" />
          HP (Top View)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-slate-900" />
          X–Y Line
        </span>
      </div>

      {/* Collapsible Bottom Control Dock with Two Linear Angle Navigators */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-10 -translate-x-1/2 w-[min(95%,720px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-xs hover:bg-slate-50 cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{dockCollapsed ? 'Show Angle Navigators' : 'Hide Controls'}</span>
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm space-y-2.5">
            {/* Two Linear Navigators: Horizontal Angle & Vertical Angle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="horiz-angle-nav" className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <Compass className="h-3.5 w-3.5 text-sky-600" />
                    Horizontal Angle
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {horizAngle}°
                  </span>
                </div>
                <input
                  id="horiz-angle-nav"
                  type="range"
                  className="eg-slider mt-1.5 w-full"
                  min={-180}
                  max={180}
                  step={1}
                  value={horizAngle}
                  onChange={(e) => applyAnglesToCamera(parseFloat(e.target.value), vertAngle)}
                />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="vert-angle-nav" className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <Compass className="h-3.5 w-3.5 text-emerald-600" />
                    Vertical Angle
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {vertAngle}°
                  </span>
                </div>
                <input
                  id="vert-angle-nav"
                  type="range"
                  className="eg-slider mt-1.5 w-full"
                  min={-89}
                  max={89}
                  step={1}
                  value={vertAngle}
                  onChange={(e) => applyAnglesToCamera(horizAngle, parseFloat(e.target.value))}
                />
              </div>
            </div>

            {/* Quick Angle Presets & View Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                {[
                  { label: 'Front (VP)', h: 0, v: 0 },
                  { label: 'Top (HP)', h: 0, v: 89 },
                  { label: 'Side (X–Y)', h: 90, v: 0 },
                  { label: '3D Angle', h: 38, v: 24 },
                ].map((preset) => {
                  const isActive =
                    Math.abs(horizAngle - preset.h) <= 2 && Math.abs(vertAngle - preset.v) <= 2;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyAnglesToCamera(preset.h, preset.v)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onProjectionModeChange(
                      projectionMode === 'perspective' ? 'orthographic' : 'perspective'
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    projectionMode === 'orthographic'
                      ? 'border-sky-600 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{projectionMode === 'orthographic' ? 'Ortho' : 'Persp'}</span>
                </button>

                {state.activeSimId !== 'm1_c1_planes' && (
                  <button
                    type="button"
                    onClick={() => setShowPlanes((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      showPlanes
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Grid className="h-3.5 w-3.5" />
                    <span>HP/VP</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowProjectors((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    showProjectors
                      ? 'border-sky-600 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Rays</span>
                </button>

                {(state.activeSimId === 'm3_c1_cutting_planes' ||
                  state.activeSimId === 'm3_qa1_sq_prism_sec' ||
                  state.activeSimId === 'm3_qa2_pent_prism_sec' ||
                  state.activeSimId === 'm3_qa3_hex_pyramid_sec' ||
                  state.activeSimId === 'm3_qa4_hex_pyramid_sec_par' ||
                  state.activeSimId === 'm3_qa5_cylinder_sec' ||
                  state.activeSimId === 'm3_qa6_sq_prism_dev' ||
                  state.activeSimId === 'm3_qa7_pent_prism_dev' ||
                  state.activeSimId === 'm3_qa8_hex_prism_dev' ||
                  state.activeSimId === 'm3_qa9_cyl_dev' ||
                  state.activeSimId === 'm3_qa10_hex_pyr_dev' ||
                  state.activeSimId === 'm3_qa11_cone_dev') && (
                  <button
                    type="button"
                    onClick={() => setExplodeCut((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      explodeCut
                        ? 'border-amber-600 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Explode</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => applyAnglesToCamera(38, 24)}
                  title="Reset Camera Angle"
                  className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
