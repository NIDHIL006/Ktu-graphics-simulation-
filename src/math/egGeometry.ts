import {
  ComputedMetric,
  Concept1Params,
  Concept3Params,
  ConstructionStep,
  EGSimulationState,
  Module1LineParams,
  Module1QA1Params,
  Module1QA3Params,
  Module1QA4Params,
  Module1QA5Params,
  Module1QA6Params,
  Module1QA7Params,
  Module1QA8Params,
  Module1QA9Params,
  Module2AxisRuleParams,
  Module2QA1Params,
  Module2QA2Params,
  Module2QA3Params,
  Module2QA4Params,
  Module2QA5Params,
  Module2QA6Params,
  Module2QA7Params,
  Module2QA8Params,
  Module2Params,
  BaseConditionType,
  Module3BaseConditionParams,
  Module3CuttingPlaneParams,
  Module3QA1Params,
  Module3QA2Params,
  Module3QA3Params,
  Module3QA4Params,
  Module3QA5Params,
  Module3DevParams,
  Module3Params,
  Module4ConceptParams,
  Module4QA1Params,
  Module4QA2Params,
  Module4QA3Params,
  Module4QA4Params,
  Module4QA5Params,
  Module4QA6Params,
  SolidShape,
} from '../types/eg';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

// ============================================================================
// MODULE 1 - CONCEPT 1: TWO PLANES OF PROJECTION (4 QUADRANTS) & X-Y LINE
// ============================================================================
export interface Concept1Solution {
  quadrantLabel: string;
  sample3D: Vec3;
  fvPosLabel: string;
  tvPosLabel: string;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveConcept1(p: Concept1Params): Concept1Solution {
  const activeQ = p.quadrantFocus === 'all' ? 1 : p.quadrantFocus;
  const signY = activeQ === 1 || activeQ === 2 ? 1 : -1;
  const signZ = activeQ === 1 || activeQ === 4 ? 1 : -1;

  const sample3D: Vec3 = {
    x: 0,
    y: p.sampleHeightHP * signY,
    z: p.sampleDistVP * signZ,
  };

  const fvPosLabel = signY > 0 ? 'Above X-Y line (on VP)' : 'Below X-Y line (on VP)';
  const tvPosLabel =
    signZ > 0
      ? 'Below X-Y after 90° CW unfold (on HP)'
      : 'Above X-Y after 90° CW unfold (on HP)';

  const qNames: Record<number, string> = {
    1: 'First Quadrant (Above HP, In front of VP)',
    2: 'Second Quadrant (Above HP, Behind VP)',
    3: 'Third Quadrant (Below HP, Behind VP)',
    4: 'Fourth Quadrant (Below HP, In front of VP)',
  };

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Two Mutually Perpendicular Planes (HP & VP)',
      description:
        'The Vertical Plane (VP) and Horizontal Plane (HP) intersect at 90° to divide 3D space into four quadrants: I, II, III, and IV.',
    },
    {
      stepNumber: 2,
      title: 'Reference Line (X–Y Line)',
      description:
        'The straight line of intersection between the Vertical Plane and Horizontal Plane is called the Reference Line (X–Y line).',
    },
    {
      stepNumber: 3,
      title: 'Front View (Elevation) & Top View (Plan)',
      description:
        'Looking from the front projects the object onto VP (Front View / Elevation). Looking from directly above projects it onto HP (Top View / Plan).',
    },
    {
      stepNumber: 4,
      title: 'Unfold HP 90° Clockwise onto 2D Sheet',
      description:
        'To represent both views on one flat drawing sheet, HP is rotated 90° clockwise (viewed from the right) around the X–Y line until it aligns with VP.',
      formula: `HP Unfold = ${p.unfoldAngle}° (0° = 3D Planes, 90° = Flat Sheet)`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Active Focus', value: p.quadrantFocus === 'all' ? 'All 4 Quadrants' : `Quadrant ${p.quadrantFocus}` },
    { label: 'HP Rotation', value: `${p.unfoldAngle}° CW` },
    { label: 'View on HP', value: 'Top View (Plan)' },
    { label: 'View on VP', value: 'Front View (Elevation)' },
    { label: 'X–Y Line', value: 'VP ∩ HP Intersection' },
  ];

  return {
    quadrantLabel: qNames[activeQ],
    sample3D,
    fvPosLabel,
    tvPosLabel,
    steps,
    metrics,
  };
}

// ============================================================================
// MODULE 1 - CONCEPT 2: LINE AB IN FIRST QUADRANT (EXACT USER NOTATION)
//   True Length (TL) = a'b1' = ab2
//   Front View Length (FVL) = a'b' = a'b2'
//   Top View Length (TVL) = ab = ab1
//   a0b0 = distance between end projectors
//   theta = inclination to HP, phi = inclination to VP
//   alpha = angle of FVL (a'b'), beta = angle of TVL (ab)
// ============================================================================
export interface LineSolution {
  A3D: Vec3;
  B3D: Vec3;
  aPrime: Vec2;
  bPrime: Vec2;
  b1Prime: Vec2; // End of TL line in FV at angle theta (TL = a'b1')
  b2Prime: Vec2; // End of FVL horizontal projection from b2 (FVL = a'b2')
  a: Vec2;
  b: Vec2;
  b2: Vec2; // End of TL line in TV at angle phi (TL = ab2)
  b1: Vec2; // End of TVL horizontal projection from b1' (TVL = ab1)
  a0X: number;
  b0X: number;
  a0b0: number;
  fvLength: number;
  tvLength: number;
  alpha: number;
  beta: number;
  effectivePhi: number;
  isClamped: boolean;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule1Line(p: Module1LineParams): LineSolution {
  const TL = Math.max(25, p.trueLength);
  const thetaDeg = Math.min(80, Math.max(0, p.theta));
  const maxPhi = Math.max(0, 88 - thetaDeg);
  const isClamped = p.phi > maxPhi;
  const phiDeg = Math.min(maxPhi, Math.max(0, p.phi));

  const theta = thetaDeg * DEG2RAD;
  const phi = phiDeg * DEG2RAD;

  const dy = TL * Math.sin(theta);
  const dz = TL * Math.sin(phi);
  const dx = Math.sqrt(Math.max(0.01, TL * TL - dy * dy - dz * dz));

  const x0 = -dx / 2;
  const yA = p.hA;
  const zA = p.dA;

  const A3D: Vec3 = { x: x0, y: yA, z: zA };
  const B3D: Vec3 = { x: x0 + dx, y: yA + dy, z: zA + dz };

  // In 2D math coordinates: +y is ABOVE XY, -y is BELOW XY
  const aPrime: Vec2 = { x: x0, y: yA };
  const bPrime: Vec2 = { x: x0 + dx, y: yA + dy };

  const a: Vec2 = { x: x0, y: -zA };
  const b: Vec2 = { x: x0 + dx, y: -(zA + dz) };

  const tvLen = Math.hypot(dx, dz); // TL * cos(theta)
  const fvLen = Math.hypot(dx, dy); // TL * cos(phi)

  // a'b1' = True Length at theta to XY (above XY)
  const b1Prime: Vec2 = {
    x: x0 + TL * Math.cos(theta),
    y: yA + TL * Math.sin(theta),
  };
  // ab1 = Top View Length along horizontal line through a (projected down from b1')
  const b1: Vec2 = {
    x: b1Prime.x,
    y: -zA,
  };

  // ab2 = True Length at phi to XY (below XY)
  const b2: Vec2 = {
    x: x0 + TL * Math.cos(phi),
    y: -(zA + TL * Math.sin(phi)),
  };
  // a'b2' = Front View Length along horizontal line through a' (projected up from b2)
  const b2Prime: Vec2 = {
    x: b2.x,
    y: yA,
  };

  const alpha = Math.atan2(dy, dx) * RAD2DEG;
  const beta = Math.atan2(dz, dx) * RAD2DEG;

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Mark End A (a\' above XY, a below XY) & Projector a₀',
      description: `Draw the X–Y reference line. At a₀, project vertically to mark a' at ${round1(yA)} mm above XY (height above HP) and a at ${round1(zA)} mm below XY (distance in front of VP).`,
    },
    {
      stepNumber: 2,
      title: 'Draw True Length a\'b₁\' at θ to HP',
      description: `From a', draw True Length line a'b₁' = ${round1(TL)} mm at θ = ${round1(thetaDeg)}° to XY. Draw the locus of B in Front View horizontally through b₁'. Project b₁' down to the horizontal through a to get TVL = ab₁.`,
      formula: `TVL = ab₁ = a'b₁'·cos(${round1(thetaDeg)}°) = ${round1(tvLen)} mm`,
    },
    {
      stepNumber: 3,
      title: 'Draw True Length ab₂ at φ to VP',
      description: `From a, draw True Length line ab₂ = ${round1(TL)} mm at φ = ${round1(phiDeg)}° below XY. Draw the locus of B in Top View horizontally through b₂. Project b₂ up to the horizontal through a' to get FVL = a'b₂'.`,
      formula: `FVL = a'b₂' = ab₂·cos(${round1(phiDeg)}°) = ${round1(fvLen)} mm`,
    },
    {
      stepNumber: 4,
      title: 'Swing Arcs to Locate b\' and b',
      description: `With center a' and radius FVL (a'b₂'), swing an arc to cut the Front View locus at b'. With center a and radius TVL (ab₁), swing an arc to cut the Top View locus at b. Notice b' and b lie on the vertical end projector b₀.`,
    },
    {
      stepNumber: 5,
      title: 'Join FVL (a\'b\') & TVL (ab) and Read α, β, a₀b₀',
      description: `Join a'b' (FVL, inclined at imaginary angle α = ${round1(alpha)}°) and ab (TVL, inclined at imaginary angle β = ${round1(beta)}°). The horizontal span on XY between end projectors is a₀b₀ = ${round1(dx)} mm.`,
      formula: `α = ${round1(alpha)}°, β = ${round1(beta)}°, a₀b₀ = ${round1(dx)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'True Length (TL = a\'b₁\' = ab₂)', value: `${round1(TL)} mm` },
    { label: 'Front View Length (FVL = a\'b\' = a\'b₂\')', value: `${round1(fvLen)} mm` },
    { label: 'Top View Length (TVL = ab = ab₁)', value: `${round1(tvLen)} mm` },
    { label: 'True Inclinations (θ, φ)', value: `θ = ${round1(thetaDeg)}°, φ = ${round1(phiDeg)}°` },
    { label: 'Imaginary Angles (α, β)', value: `α = ${round1(alpha)}°, β = ${round1(beta)}°` },
    { label: 'End Projectors Dist (a₀b₀)', value: `${round1(dx)} mm` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    b1Prime,
    b2Prime,
    a,
    b,
    b2,
    b1,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    fvLength: fvLen,
    tvLength: tvLen,
    alpha,
    beta,
    effectivePhi: phiDeg,
    isClamped,
    steps,
    metrics,
  };
}

// ============================================================================
// MODULE 2: PLANES & SOLIDS (3-Stage Change of Position Method)
// ============================================================================
export interface SolidMeshData {
  vertices: Vec3[];
  faces: number[][];
  edges: [number, number][];
  axisStart: Vec3;
  axisEnd: Vec3;
  stage1Vertices: Vec3[];
  stage2Vertices: Vec3[];
  stage3Vertices: Vec3[];
  stage1Axis: [Vec3, Vec3];
  stage2Axis: [Vec3, Vec3];
  stage3Axis: [Vec3, Vec3];
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function getPolygonSides(solid: SolidShape): number {
  if (solid === 'square_prism' || solid === 'square_pyramid' || solid === 'square_lamina') return 4;
  if (solid === 'pentagonal_prism' || solid === 'pentagonal_pyramid') return 5;
  if (solid === 'hexagonal_prism' || solid === 'hexagonal_pyramid') return 6;
  return 24;
}

export function isPyramidOrCone(solid: SolidShape): boolean {
  return (
    solid === 'square_pyramid' ||
    solid === 'pentagonal_pyramid' ||
    solid === 'hexagonal_pyramid' ||
    solid === 'cone'
  );
}

export function isLamina(solid: SolidShape): boolean {
  return solid === 'square_lamina';
}

function buildBasePolygon(
  sides: number,
  baseSide: number,
  restingOn: 'edge' | 'corner',
  isCircular: boolean
): Vec2[] {
  const R = isCircular ? baseSide / 2 : baseSide / (2 * Math.sin(Math.PI / sides));
  const pts: Vec2[] = [];
  const startAngle = restingOn === 'edge' ? Math.PI / sides : 0;
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (i * 2 * Math.PI) / sides;
    pts.push({ x: R * Math.cos(a), y: R * Math.sin(a) });
  }
  return pts;
}

function rotatePointZ(p: Vec3, pivotX: number, pivotY: number, angleRad: number): Vec3 {
  const dx = p.x - pivotX;
  const dy = p.y - pivotY;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: pivotX + dx * c - dy * s,
    y: pivotY + dx * s + dy * c,
    z: p.z,
  };
}

function rotatePointY(p: Vec3, angleRad: number): Vec3 {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: p.x * c + p.z * s,
    y: p.y,
    z: -p.x * s + p.z * c,
  };
}

export function solveModule2(p: Module2Params): SolidMeshData {
  const sides = getPolygonSides(p.solid);
  const isCircular = p.solid === 'cylinder' || p.solid === 'cone';
  const base2D = buildBasePolygon(sides, p.baseSide, p.restingOn, isCircular);

  const vertices1: Vec3[] = [];
  const faces: number[][] = [];
  const edges: [number, number][] = [];

  if (isLamina(p.solid)) {
    base2D.forEach((pt) => vertices1.push({ x: pt.x, y: 0, z: pt.y }));
    faces.push(base2D.map((_, i) => i));
    for (let i = 0; i < sides; i++) edges.push([i, (i + 1) % sides]);
  } else if (isPyramidOrCone(p.solid)) {
    base2D.forEach((pt) => vertices1.push({ x: pt.x, y: 0, z: pt.y }));
    const apexIdx = sides;
    vertices1.push({ x: 0, y: p.axisHeight, z: 0 });
    faces.push([...Array(sides).keys()].reverse());
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      faces.push([i, next, apexIdx]);
      edges.push([i, next]);
      edges.push([i, apexIdx]);
    }
  } else {
    base2D.forEach((pt) => vertices1.push({ x: pt.x, y: 0, z: pt.y }));
    base2D.forEach((pt) => vertices1.push({ x: pt.x, y: p.axisHeight, z: pt.y }));
    faces.push([...Array(sides).keys()].reverse());
    faces.push([...Array(sides).keys()].map((i) => i + sides));
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      faces.push([i, next, next + sides, i + sides]);
      edges.push([i, next]);
      edges.push([i + sides, next + sides]);
      edges.push([i, i + sides]);
    }
  }

  const pivotX = Math.max(...base2D.map((v) => v.x));
  const tiltDeg = isLamina(p.solid) ? p.theta : 90 - p.theta;
  const tiltRad = -tiltDeg * DEG2RAD;

  const axis1Start: Vec3 = { x: 0, y: 0, z: 0 };
  const axis1End: Vec3 = { x: 0, y: isLamina(p.solid) ? 0 : p.axisHeight, z: 0 };

  const rawStage2 = vertices1.map((v) => rotatePointZ(v, pivotX, 0, tiltRad));
  const cx2 = (Math.min(...rawStage2.map((v) => v.x)) + Math.max(...rawStage2.map((v) => v.x))) / 2;
  const stage2Vertices = rawStage2.map((v) => ({ x: v.x - cx2, y: v.y, z: v.z }));
  const stage2AxisStartRaw = rotatePointZ(axis1Start, pivotX, 0, tiltRad);
  const stage2AxisEndRaw = rotatePointZ(axis1End, pivotX, 0, tiltRad);
  const stage2Axis: [Vec3, Vec3] = [
    { x: stage2AxisStartRaw.x - cx2, y: stage2AxisStartRaw.y, z: stage2AxisStartRaw.z },
    { x: stage2AxisEndRaw.x - cx2, y: stage2AxisEndRaw.y, z: stage2AxisEndRaw.z },
  ];

  const rotYRad =
    isLamina(p.solid) || p.restingOn === 'edge' ? (90 - p.phi) * DEG2RAD : -p.phi * DEG2RAD;

  const stage3Vertices = stage2Vertices.map((v) => rotatePointY(v, rotYRad));
  const stage3Axis: [Vec3, Vec3] = [
    rotatePointY(stage2Axis[0], rotYRad),
    rotatePointY(stage2Axis[1], rotYRad),
  ];

  const activeVertices =
    p.stage === 1 ? vertices1 : p.stage === 2 ? stage2Vertices : stage3Vertices;
  const activeAxis =
    p.stage === 1 ? [axis1Start, axis1End] : p.stage === 2 ? stage2Axis : stage3Axis;

  const solidLabel = p.solid.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1: Simple Position on HP',
      description: `Assume the ${solidLabel} rests upright on HP with its base ${p.restingOn === 'edge' ? 'edge perpendicular to VP' : 'corner on the right'}.`,
    },
    {
      stepNumber: 2,
      title: `Stage 2: Inclined at θ = ${p.theta}° to HP`,
      description: `Tilt Stage 1 Front View so the axis makes θ = ${p.theta}° with XY and project downward to meet Stage 1 Top View loci.`,
    },
    {
      stepNumber: 3,
      title: `Stage 3: Inclined at φ = ${p.phi}° to VP`,
      description: `Rotate Stage 2 Top View by ${p.phi}° to XY and project upward to obtain the final Front View.`,
    },
  ];

  const axisTVLen = Math.hypot(
    stage2Axis[1].x - stage2Axis[0].x,
    stage2Axis[1].z - stage2Axis[0].z
  );

  const metrics: ComputedMetric[] = [
    { label: 'Solid / Plane', value: solidLabel },
    { label: 'Stage', value: `Stage ${p.stage} of 3` },
    { label: 'HP Inclination (θ)', value: `${p.theta}°` },
    { label: 'VP Inclination (φ)', value: `${p.phi}°` },
    { label: 'Axis TV Length', value: `${round1(axisTVLen)} mm` },
  ];

  return {
    vertices: activeVertices,
    faces,
    edges,
    axisStart: activeAxis[0],
    axisEnd: activeAxis[1],
    stage1Vertices: vertices1,
    stage2Vertices,
    stage3Vertices,
    stage1Axis: [axis1Start, axis1End],
    stage2Axis,
    stage3Axis,
    steps,
    metrics,
  };
}

// ============================================================================
// MODULE 3: SECTION OF SOLIDS & DEVELOPMENT OF SURFACES
// ============================================================================
export interface SectionSolution {
  baseVertices: Vec3[];
  retainedFaces: number[][];
  removedFaces: number[][];
  sectionPolygon3D: Vec3[];
  trueShape2D: Vec2[];
  developmentPanels: {
    width: number;
    height: number;
    leftCutH: number;
    rightCutH: number;
  }[];
  radialDev?: {
    slantLength: number;
    sectorAngleDeg: number;
    points: { angleDeg: number; radius: number }[];
  };
  sectionPlaneNormal: Vec3;
  sectionPlanePoint: Vec3;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function clipPolygonByPlane(
  poly: Vec3[],
  planeNormal: Vec3,
  planePoint: Vec3,
  keepPositive: boolean
): Vec3[] {
  if (poly.length < 3) return [];
  const dist = (v: Vec3) => {
    const d =
      (v.x - planePoint.x) * planeNormal.x +
      (v.y - planePoint.y) * planeNormal.y +
      (v.z - planePoint.z) * planeNormal.z;
    return keepPositive ? d : -d;
  };
  const out: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = dist(a);
    const db = dist(b);
    const aIn = da >= -1e-5;
    const bIn = db >= -1e-5;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push({
        x: a.x + t * (b.x - a.x),
        y: a.y + t * (b.y - a.y),
        z: a.z + t * (b.z - a.z),
      });
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push({
        x: a.x + t * (b.x - a.x),
        y: a.y + t * (b.y - a.y),
        z: a.z + t * (b.z - a.z),
      });
      out.push(b);
    }
  }
  return out;
}

export function solveModule3(p: Module3Params): SectionSolution {
  const isCylOrCone = p.solid === 'cylinder' || p.solid === 'cone';
  const isPyr = p.solid === 'square_pyramid' || p.solid === 'cone';
  const sides =
    p.solid === 'square_pyramid' ? 4 : p.solid === 'hexagonal_prism' ? 6 : 24;

  const R = isCylOrCone ? p.baseSide / 2 : p.baseSide / (2 * Math.sin(Math.PI / sides));
  const startAngle = p.solid === 'square_pyramid' ? Math.PI / 4 : 0;

  const base2D: Vec2[] = [];
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (i * 2 * Math.PI) / sides;
    base2D.push({ x: R * Math.cos(a), y: R * Math.sin(a) });
  }

  const verts: Vec3[] = [];
  const faces: number[][] = [];
  if (isPyr) {
    base2D.forEach((pt) => verts.push({ x: pt.x, y: 0, z: pt.y }));
    const apexIdx = sides;
    verts.push({ x: 0, y: p.axisHeight, z: 0 });
    faces.push([...Array(sides).keys()].reverse());
    for (let i = 0; i < sides; i++) faces.push([i, (i + 1) % sides, apexIdx]);
  } else {
    base2D.forEach((pt) => verts.push({ x: pt.x, y: 0, z: pt.y }));
    base2D.forEach((pt) => verts.push({ x: pt.x, y: p.axisHeight, z: pt.y }));
    faces.push([...Array(sides).keys()].reverse());
    faces.push([...Array(sides).keys()].map((i) => i + sides));
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      faces.push([i, next, next + sides, i + sides]);
    }
  }

  const alpha = p.sectionAngle * DEG2RAD;
  const planeNormal: Vec3 = { x: Math.sin(alpha), y: -Math.cos(alpha), z: 0 };
  const planePoint: Vec3 = { x: 0, y: p.cutHeight, z: 0 };

  const retainedVertices: Vec3[] = [];
  const retainedFaces: number[][] = [];
  const removedVertices: Vec3[] = [];
  const removedFaces: number[][] = [];

  const pushPoly = (poly: Vec3[], vArr: Vec3[], fArr: number[][]) => {
    if (poly.length < 3) return;
    const baseIdx = vArr.length;
    const idxList: number[] = [];
    poly.forEach((pt, idx) => {
      vArr.push(pt);
      idxList.push(baseIdx + idx);
    });
    fArr.push(idxList);
  };

  faces.forEach((f) => {
    const poly = f.map((idx) => verts[idx]);
    pushPoly(clipPolygonByPlane(poly, planeNormal, planePoint, true), retainedVertices, retainedFaces);
    pushPoly(clipPolygonByPlane(poly, planeNormal, planePoint, false), removedVertices, removedFaces);
  });

  const sectionPtsRaw: Vec3[] = [];
  retainedVertices.forEach((v) => {
    const d =
      (v.x - planePoint.x) * planeNormal.x +
      (v.y - planePoint.y) * planeNormal.y +
      (v.z - planePoint.z) * planeNormal.z;
    if (Math.abs(d) < 1e-3) {
      if (!sectionPtsRaw.some((q) => Math.hypot(q.x - v.x, q.y - v.y, q.z - v.z) < 1e-2)) {
        sectionPtsRaw.push(v);
      }
    }
  });

  const uAxis: Vec3 = { x: Math.cos(alpha), y: Math.sin(alpha), z: 0 };
  const centroid = { x: 0, y: 0, z: 0 };
  if (sectionPtsRaw.length > 0) {
    sectionPtsRaw.forEach((pt) => {
      centroid.x += pt.x;
      centroid.y += pt.y;
      centroid.z += pt.z;
    });
    centroid.x /= sectionPtsRaw.length;
    centroid.y /= sectionPtsRaw.length;
    centroid.z /= sectionPtsRaw.length;
  }

  const sectionPolygon3D = [...sectionPtsRaw].sort((a, b) => {
    const au = (a.x - centroid.x) * uAxis.x + (a.y - centroid.y) * uAxis.y;
    const aw = a.z - centroid.z;
    const bu = (b.x - centroid.x) * uAxis.x + (b.y - centroid.y) * uAxis.y;
    const bw = b.z - centroid.z;
    return Math.atan2(aw, au) - Math.atan2(bw, bu);
  });

  if (sectionPolygon3D.length >= 3) {
    pushPoly(sectionPolygon3D, retainedVertices, retainedFaces);
  }

  const trueShape2D: Vec2[] = sectionPolygon3D.map((pt) => ({
    x: (pt.x - centroid.x) * uAxis.x + (pt.y - centroid.y) * uAxis.y,
    y: pt.z - centroid.z,
  }));

  const devSides = isCylOrCone ? 12 : sides;
  const devBase2D: Vec2[] = [];
  for (let i = 0; i < devSides; i++) {
    const a = startAngle + (i * 2 * Math.PI) / devSides;
    devBase2D.push({ x: R * Math.cos(a), y: R * Math.sin(a) });
  }

  const cutHeightAtX = (xVal: number): number =>
    Math.max(0, Math.min(p.axisHeight, p.cutHeight + xVal * Math.tan(alpha)));

  const developmentPanels = [];
  let radialDev: SectionSolution['radialDev'] = undefined;

  if (!isPyr) {
    const panelWidth = isCylOrCone ? (Math.PI * p.baseSide) / devSides : p.baseSide;
    for (let i = 0; i < devSides; i++) {
      const p1 = devBase2D[i];
      const p2 = devBase2D[(i + 1) % devSides];
      developmentPanels.push({
        width: panelWidth,
        height: p.axisHeight,
        leftCutH: cutHeightAtX(p1.x),
        rightCutH: cutHeightAtX(p2.x),
      });
    }
  } else {
    const slantLength = Math.hypot(R, p.axisHeight);
    const sectorAngleDeg = isCylOrCone
      ? (180 * p.baseSide) / slantLength
      : devSides * (2 * Math.asin(p.baseSide / (2 * slantLength)) * RAD2DEG);
    const stepAng = sectorAngleDeg / devSides;
    const pts = [];
    for (let i = 0; i <= devSides; i++) {
      const bPt = devBase2D[i % devSides];
      const denom = p.axisHeight * Math.cos(alpha) + bPt.x * Math.sin(alpha);
      let t = 1;
      if (Math.abs(denom) > 1e-5) {
        t = (p.cutHeight * Math.cos(alpha) + bPt.x * Math.sin(alpha)) / denom;
      }
      t = Math.max(0, Math.min(1, t));
      pts.push({ angleDeg: i * stepAng, radius: (1 - t) * slantLength });
    }
    radialDev = { slantLength, sectorAngleDeg, points: pts };
  }

  let area = 0;
  for (let i = 0; i < trueShape2D.length; i++) {
    const p1 = trueShape2D[i];
    const p2 = trueShape2D[(i + 1) % trueShape2D.length];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  area = Math.abs(area) / 2;

  const steps: ConstructionStep[] = [
    { stepNumber: 1, title: 'Draw Simple Position Views', description: 'Draw Top and Front views of the solid resting on HP.' },
    { stepNumber: 2, title: `Draw Cutting Plane (VT) at ${p.sectionAngle}°`, description: `Draw the AIP trace at ${p.sectionAngle}° to XY passing through axis height ${p.cutHeight} mm.` },
    { stepNumber: 3, title: 'Project Sectional Top View', description: 'Project section points down into Top View and apply 45° hatching.' },
    { stepNumber: 4, title: 'Construct True Shape & Development', description: 'Draw auxiliary line parallel to VT for True Shape and unfold lateral surface.', formula: `True Shape Area ≈ ${round1(area)} mm²` },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Section Angle', value: `${p.sectionAngle}° to HP` },
    { label: 'Cut Height', value: `${p.cutHeight} mm` },
    { label: 'True Shape Area', value: `${round1(area)} mm²` },
  ];

  const offset = retainedVertices.length;
  const unifiedVerts = [...retainedVertices, ...removedVertices];
  const shiftedRemovedFaces = removedFaces.map((f) => f.map((idx) => idx + offset));

  return {
    baseVertices: unifiedVerts,
    retainedFaces,
    removedFaces: shiftedRemovedFaces,
    sectionPolygon3D,
    trueShape2D,
    developmentPanels,
    radialDev,
    sectionPlaneNormal: planeNormal,
    sectionPlanePoint: planePoint,
    steps,
    metrics,
  };
}

// ============================================================================
// MODULE 4: ISOMETRIC PROJECTION & COMBINED SOLIDS (CONCEPT 1 + Q1–Q6)
// ============================================================================

export const ISO_SCALE_FACTOR = Math.SQRT2 / Math.sqrt(3); // ≈ 0.8164966
const ISO_COS30 = Math.sqrt(3) / 2; // ≈ 0.8660254

export function isoProject2D(x: number, y: number, z: number, scale = 1): Vec2 {
  return {
    x: (x - z) * ISO_COS30 * scale,
    y: ((x + z) * 0.5 - y) * scale,
  };
}

export interface IsoSolidPart {
  id: string;
  label: string;
  kind:
    | 'box'
    | 'prism'
    | 'frustum_poly'
    | 'pyramid'
    | 'cylinder'
    | 'frustum_cone'
    | 'sphere'
    | 'hemisphere';
  y0: number;
  height: number;
  botPts?: Vec2[]; // XZ polygon coordinates (y = y0)
  topPts?: Vec2[]; // XZ polygon coordinates (y = y0 + height)
  rBot?: number;
  rTop?: number;
  colorHex: string;
  threeColor: number;
  strokeHex?: string;
}

export interface Module4IsoSolution {
  parts: IsoSolidPart[];
  scaleFactor: number;
  totalHeight: number;
  boundingWidth: number;
  boundingDepth: number;
  isSphereTrueRadiusRule?: boolean;
  orthoNote?: string;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function makeRectXZ(w: number, d: number): Vec2[] {
  return [
    { x: -w / 2, y: -d / 2 },
    { x: w / 2, y: -d / 2 },
    { x: w / 2, y: d / 2 },
    { x: -w / 2, y: d / 2 },
  ];
}

function makeTriBackEdgeParallelXZ(edge: number): Vec2[] {
  const h = (edge * Math.sqrt(3)) / 2;
  const zBack = -h / 3;
  const zFront = (2 * h) / 3;
  return [
    { x: -edge / 2, y: zBack },
    { x: edge / 2, y: zBack },
    { x: 0, y: zFront },
  ];
}

export function solveModule4Concept1(p: Module4ConceptParams): Module4IsoSolution {
  const a = p.sampleSize;
  const s = p.compareMode === 'projection' ? ISO_SCALE_FACTOR : 1.0;
  const boxPts = makeRectXZ(a, a);
  return {
    parts: [
      {
        id: 'cube',
        label: `Cube ${a} mm`,
        kind: 'box',
        y0: 0,
        height: a,
        botPts: boxPts,
        topPts: boxPts,
        colorHex: '#E0F2FE',
        threeColor: 0x0284c7,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: s,
    totalHeight: a,
    boundingWidth: a,
    boundingDepth: a,
    steps: [
      {
        stepNumber: 1,
        title: 'Construct Isometric Scale (45° & 30°)',
        description:
          'Draw a horizontal baseline. Draw a 45° ray (True Length) and a 30° ray (Isometric Length). Drop vertical projectors from True Length marks to the 30° ray.',
        formula: 'Iso Length / True Length = cos 45° / cos 30° = √2 / √3 ≈ 0.8165',
      },
      {
        stepNumber: 2,
        title: 'Isometric View (True Length 1.0×)',
        description:
          'Plot all measurements parallel to the 30°/30°/90° isometric axes directly using true lengths (scale = 1.0×). The drawing appears ~22.5% larger linearly.',
      },
      {
        stepNumber: 3,
        title: 'Isometric Projection (Iso Scale 0.8165×)',
        description:
          'Use foreshortened lengths from the isometric scale (0.8165 × true length) along the three isometric axes. Represents the true orthographic projection along the cube diagonal.',
        formula: `Cube ${a} mm → Iso side = ${round1(a * ISO_SCALE_FACTOR)} mm`,
      },
    ],
    metrics: [
      { label: 'True Cube Side', value: `${a} mm` },
      { label: 'Iso Scale Factor', value: '√2/√3 ≈ 0.8165' },
      { label: 'Iso Projected Side', value: `${round1(a * ISO_SCALE_FACTOR)} mm` },
      { label: 'View Mode', value: p.compareMode === 'both' ? 'Side-by-Side' : p.compareMode === 'view' ? 'Iso View' : 'Iso Proj' },
    ],
  };
}

export function solveModule4QA1(p: Module4QA1Params): Module4IsoSolution {
  const poly = getBasePolygonXZ('pent_par_near', p.baseEdge, 0);
  const pts2D: Vec2[] = poly.pts.map((pt) => ({ x: pt.x, y: pt.z }));
  const xs = pts2D.map((v) => v.x);
  const zs = pts2D.map((v) => v.y);
  const w = Math.max(...xs) - Math.min(...xs);
  const d = Math.max(...zs) - Math.min(...zs);

  return {
    parts: [
      {
        id: 'pent_prism',
        label: 'Pentagonal Prism',
        kind: 'prism',
        y0: 0,
        height: p.axisHeight,
        botPts: pts2D,
        topPts: pts2D,
        colorHex: '#BAE6FD',
        threeColor: 0x0284c7,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: 1.0,
    totalHeight: p.axisHeight,
    boundingWidth: w,
    boundingDepth: d,
    orthoNote: 'Edge a–b ∥ VP (nearer to VP)',
    steps: [
      {
        stepNumber: 1,
        title: 'Draw Orthographic Views (FV & TV)',
        description: `Draw the regular pentagon of side ${p.baseEdge} mm in Top View with one edge parallel to XY. Project the Front View rectangle of height ${p.axisHeight} mm above XY.`,
      },
      {
        stepNumber: 2,
        title: 'Enclose Pentagon in Bounding Box',
        description: `Draw the minimum enclosing rectangle around the pentagon in Top View: width = ${round1(w)} mm, depth = ${round1(d)} mm. Transfer vertex offsets from box corners.`,
      },
      {
        stepNumber: 3,
        title: 'Draw Isometric View (True Length 1.0×)',
        description:
          'Construct the enclosing isometric box along 30° axes with true lengths. Mark the 5 bottom and 5 top vertices using box offsets, then join visible edges.',
      },
      {
        stepNumber: 4,
        title: 'Draw Isometric Projection (Iso Scale 0.8165×)',
        description: `Scale all lengths by 0.8165 (base edge = ${round1(p.baseEdge * ISO_SCALE_FACTOR)} mm, height = ${round1(p.axisHeight * ISO_SCALE_FACTOR)} mm) and repeat the box construction.`,
      },
    ],
    metrics: [
      { label: 'Base Edge', value: `${p.baseEdge} mm` },
      { label: 'Axis Height', value: `${p.axisHeight} mm` },
      { label: 'Bounding Box (W×D)', value: `${round1(w)} × ${round1(d)} mm` },
      { label: 'Iso Projected Height', value: `${round1(p.axisHeight * ISO_SCALE_FACTOR)} mm` },
    ],
  };
}

export function solveModule4QA2(p: Module4QA2Params): Module4IsoSolution {
  const platePts = makeRectXZ(p.plateSide, p.plateSide);
  const totalH = p.plateHeight + p.sphereRadius * 2;
  return {
    parts: [
      {
        id: 'sq_plate',
        label: 'Square Plate',
        kind: 'box',
        y0: 0,
        height: p.plateHeight,
        botPts: platePts,
        topPts: platePts,
        colorHex: '#E2E8F0',
        threeColor: 0x64748b,
        strokeHex: '#0F172A',
      },
      {
        id: 'sphere',
        label: `Sphere R${p.sphereRadius}`,
        kind: 'sphere',
        y0: p.plateHeight,
        height: p.sphereRadius * 2,
        rBot: p.sphereRadius,
        colorHex: '#BAE6FD',
        threeColor: 0x0284c7,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: 1.0,
    totalHeight: totalH,
    boundingWidth: p.plateSide,
    boundingDepth: p.plateSide,
    isSphereTrueRadiusRule: true,
    steps: [
      {
        stepNumber: 1,
        title: 'Draw the Square Plate',
        description: `Construct the square plate of side ${p.plateSide} mm and height ${p.plateHeight} mm. Locate center P on the top face by intersecting its diagonals.`,
      },
      {
        stepNumber: 2,
        title: 'Locate Sphere Center (O)',
        description: `From contact point P on the top face, draw a vertical line upwards equal to the sphere radius R = ${p.sphereRadius} mm (or ${round1(p.sphereRadius * ISO_SCALE_FACTOR)} mm in Isometric Projection).`,
        formula: `Iso center height above top = 0.8165 × ${p.sphereRadius} = ${round1(p.sphereRadius * ISO_SCALE_FACTOR)} mm`,
      },
      {
        stepNumber: 3,
        title: 'Apply Isometric Sphere Radius Rule',
        description:
          'In Isometric View, draw the sphere with radius = 1.22 × R (where R is the true radius of the sphere). In Isometric Projection, use the true radius R.',
        formula: `Iso View R = 1.22 × ${p.sphereRadius} = ${round1(p.sphereRadius * 1.22)} mm · Iso Proj = True R = ${p.sphereRadius} mm`,
      },
    ],
    metrics: [
      { label: 'Square Plate', value: `${p.plateSide}×${p.plateSide}×${p.plateHeight} mm` },
      { label: 'True Sphere R', value: `${p.sphereRadius} mm (Ø${p.sphereRadius * 2})` },
      { label: 'Iso View R (1.22×R)', value: `${round1(p.sphereRadius * 1.22)} mm` },
      { label: 'Iso Proj R (True)', value: `${p.sphereRadius} mm` },
    ],
  };
}

export function solveModule4QA3(p: Module4QA3Params): Module4IsoSolution {
  const s = p.useIsoScale ? ISO_SCALE_FACTOR : 1.0;
  const rBot = p.baseDia / 2;
  const rTop = Math.min(p.topDia / 2, rBot - 2);
  const rSph = p.sphereDia / 2;
  return {
    parts: [
      {
        id: 'frustum_cone',
        label: 'Frustum of Cone',
        kind: 'frustum_cone',
        y0: 0,
        height: p.coneHeight,
        rBot,
        rTop,
        colorHex: '#E2E8F0',
        threeColor: 0x475569,
        strokeHex: '#0F172A',
      },
      {
        id: 'sphere',
        label: `Sphere Ø${p.sphereDia}`,
        kind: 'sphere',
        y0: p.coneHeight,
        height: p.sphereDia,
        rBot: rSph,
        colorHex: '#BAE6FD',
        threeColor: 0x0284c7,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: s,
    totalHeight: p.coneHeight + p.sphereDia,
    boundingWidth: p.baseDia,
    boundingDepth: p.baseDia,
    isSphereTrueRadiusRule: true,
    steps: [
      {
        stepNumber: 1,
        title: 'Base & Top Isometric Ellipses',
        description: `Draw the bottom circle Ø${p.baseDia} mm and top circle Ø${p.topDia} mm (height ${p.coneHeight} mm above base) as isometric ellipses inside their bounding rhombi (4-center method).`,
      },
      {
        stepNumber: 2,
        title: 'Join Outer Tangents',
        description: 'Draw smooth outer tangent lines connecting the base ellipse to the top ellipse to complete the frustum of the cone. Erase hidden rear arc of the base.',
      },
      {
        stepNumber: 3,
        title: 'Place Sphere Centrally on Top',
        description: p.useIsoScale
          ? `From the center of the top ellipse, measure ${round1(rSph * s)} mm vertically upward to center O. In Isometric Projection, use true radius R = ${rSph} mm.`
          : `From the center of the top ellipse, measure ${round1(rSph)} mm vertically upward to center O. In Isometric View, draw sphere radius = 1.22 × R = ${round1(rSph * 1.22)} mm.`,
        formula: p.useIsoScale
          ? `Iso Projection Sphere Radius = True R = ${rSph} mm`
          : `Iso View Sphere Radius = 1.22 × ${rSph} = ${round1(rSph * 1.22)} mm`,
      },
    ],
    metrics: [
      { label: 'Frustum Base Ø', value: `${p.baseDia} mm` },
      { label: 'Frustum Top Ø', value: `${p.topDia} mm` },
      { label: 'Iso View R (1.22×R)', value: `${round1(rSph * 1.22)} mm` },
      { label: 'Iso Proj R (True)', value: `${rSph} mm` },
    ],
  };
}

export function solveModule4QA4(p: Module4QA4Params): Module4IsoSolution {
  const s = p.useIsoScale ? ISO_SCALE_FACTOR : 1.0;
  const botPoly = getBasePolygonXZ('hex_par', p.baseSide, 0);
  const topPoly = getBasePolygonXZ('hex_par', Math.min(p.topSide, p.baseSide - 2), 0);
  const rHemi = p.hemiDia / 2;
  return {
    parts: [
      {
        id: 'hex_frustum',
        label: 'Hexagonal Pyramid Frustum',
        kind: 'frustum_poly',
        y0: 0,
        height: p.frustumHeight,
        botPts: botPoly.pts.map((pt) => ({ x: pt.x, y: pt.z })),
        topPts: topPoly.pts.map((pt) => ({ x: pt.x, y: pt.z })),
        colorHex: '#E2E8F0',
        threeColor: 0x475569,
        strokeHex: '#0F172A',
      },
      {
        id: 'hemisphere',
        label: `Hemisphere Ø${p.hemiDia}`,
        kind: 'hemisphere',
        y0: p.frustumHeight,
        height: rHemi,
        rBot: rHemi,
        colorHex: '#BBF7D0',
        threeColor: 0x059669,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: s,
    totalHeight: p.frustumHeight + rHemi,
    boundingWidth: p.baseSide * 2,
    boundingDepth: p.baseSide * Math.sqrt(3),
    isSphereTrueRadiusRule: true,
    steps: [
      {
        stepNumber: 1,
        title: 'Apply Isometric Scale (0.8165×)',
        description: `Multiply frustum dimensions by 0.8165: base side ${p.baseSide} → ${round1(p.baseSide * ISO_SCALE_FACTOR)} mm, top side ${p.topSide} → ${round1(p.topSide * ISO_SCALE_FACTOR)} mm, height ${p.frustumHeight} → ${round1(p.frustumHeight * ISO_SCALE_FACTOR)} mm.`,
        formula: `Iso Factor = √2 / √3 ≈ 0.8165`,
      },
      {
        stepNumber: 2,
        title: 'Construct Hexagonal Frustum',
        description:
          'Using the enclosing rectangle method, plot both base and top hexagons aligned coaxially along the vertical axis. Join visible slant edges.',
      },
      {
        stepNumber: 3,
        title: 'Construct Hemisphere on Flat Base',
        description: p.useIsoScale
          ? `At height ${p.frustumHeight} mm, draw the flat circular base Ø${p.hemiDia} mm as an isometric ellipse. In Isometric Projection, use true radius R = ${rHemi} mm for the upper dome.`
          : `At height ${p.frustumHeight} mm, draw the flat circular base Ø${p.hemiDia} mm as an isometric ellipse. In Isometric View, use radius = 1.22 × R = ${round1(rHemi * 1.22)} mm for the dome.`,
        formula: p.useIsoScale
          ? `Iso Projection Dome Radius = True R = ${rHemi} mm`
          : `Iso View Dome Radius = 1.22 × ${rHemi} = ${round1(rHemi * 1.22)} mm`,
      },
    ],
    metrics: [
      { label: 'Hex Base / Top', value: `${p.baseSide} / ${p.topSide} mm` },
      { label: 'Frustum Height', value: `${p.frustumHeight} mm` },
      { label: 'Iso View R (1.22×R)', value: `${round1(rHemi * 1.22)} mm` },
      { label: 'Iso Proj R (True)', value: `${rHemi} mm` },
    ],
  };
}

export function solveModule4QA5(p: Module4QA5Params): Module4IsoSolution {
  const s = p.useIsoScale ? ISO_SCALE_FACTOR : 1.0;
  const hexPoly = getBasePolygonXZ('hex_par', p.slabSide, 0);
  const pyrBasePts = makeRectXZ(p.pyrSide, p.pyrSide);
  return {
    parts: [
      {
        id: 'hex_slab',
        label: 'Hexagonal Slab',
        kind: 'prism',
        y0: 0,
        height: p.slabHeight,
        botPts: hexPoly.pts.map((pt) => ({ x: pt.x, y: pt.z })),
        topPts: hexPoly.pts.map((pt) => ({ x: pt.x, y: pt.z })),
        colorHex: '#E2E8F0',
        threeColor: 0x64748b,
        strokeHex: '#0F172A',
      },
      {
        id: 'sq_pyramid',
        label: 'Square Pyramid',
        kind: 'pyramid',
        y0: p.slabHeight,
        height: p.pyrHeight,
        botPts: pyrBasePts,
        colorHex: '#BAE6FD',
        threeColor: 0x0284c7,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: s,
    totalHeight: p.slabHeight + p.pyrHeight,
    boundingWidth: p.slabSide * 2,
    boundingDepth: p.slabSide * Math.sqrt(3),
    orthoNote: 'One edge of hex slab & square pyramid ∥ VP',
    steps: [
      {
        stepNumber: 1,
        title: 'Draw Hexagonal Slab (Edges ∥ VP)',
        description: `Enclose the hexagon (side ${p.slabSide} mm) in a rectangle of ${p.slabSide * 2} × ${round1(p.slabSide * Math.sqrt(3))} mm. Plot the slab in isometric view with height ${p.slabHeight} mm.`,
      },
      {
        stepNumber: 2,
        title: 'Align Square Base Coaxially',
        description: `On the top face of the slab (y = ${p.slabHeight} mm), locate the center and construct the ${p.pyrSide} × ${p.pyrSide} mm square base with one edge parallel to the hex edge (∥ VP).`,
      },
      {
        stepNumber: 3,
        title: 'Locate Apex & Join Slant Edges',
        description: `Raise a vertical axis of ${p.pyrHeight} mm from the center to apex O. Connect O to all visible corners of the square base.`,
      },
    ],
    metrics: [
      { label: 'Hex Slab', value: `Side ${p.slabSide}, H ${p.slabHeight} mm` },
      { label: 'Square Pyramid', value: `Base ${p.pyrSide}, H ${p.pyrHeight} mm` },
      { label: 'Total Height', value: `${p.slabHeight + p.pyrHeight} mm` },
      { label: 'Scale Mode', value: p.useIsoScale ? 'Iso Proj (0.8165×)' : 'Iso View (1.0×)' },
    ],
  };
}

export function solveModule4QA6(p: Module4QA6Params): Module4IsoSolution {
  const s = p.useIsoScale ? ISO_SCALE_FACTOR : 1.0;
  const rDisc = p.discDia / 2;
  const triPts = makeTriBackEdgeParallelXZ(p.triEdge);
  return {
    parts: [
      {
        id: 'circ_disc',
        label: `Circular Disc Ø${p.discDia}`,
        kind: 'cylinder',
        y0: 0,
        height: p.discHeight,
        rBot: rDisc,
        rTop: rDisc,
        colorHex: '#E2E8F0',
        threeColor: 0x64748b,
        strokeHex: '#0F172A',
      },
      {
        id: 'tri_prism',
        label: 'Triangular Prism',
        kind: 'prism',
        y0: p.discHeight,
        height: p.triHeight,
        botPts: triPts,
        topPts: triPts,
        colorHex: '#FDE68A',
        threeColor: 0xd97706,
        strokeHex: '#0F172A',
      },
    ],
    scaleFactor: s,
    totalHeight: p.discHeight + p.triHeight,
    boundingWidth: p.discDia,
    boundingDepth: p.discDia,
    orthoNote: 'One base edge of triangular prism ∥ VP & nearer to VP',
    steps: [
      {
        stepNumber: 1,
        title: 'Draw Circular Disc (Base on HP)',
        description: `Draw the bottom and top isometric ellipses of diameter ${p.discDia} mm separated vertically by ${p.discHeight} mm. Join vertical outer tangents.`,
      },
      {
        stepNumber: 2,
        title: 'Locate Coaxial Equilateral Triangle',
        description: `Centered on the top face (y = ${p.discHeight} mm), plot the equilateral triangle (side ${p.triEdge} mm) with its rear edge parallel to and nearer to VP, and opposite vertex pointing forward.`,
        formula: `Triangle height = √3/2 × ${p.triEdge} = ${round1((p.triEdge * Math.sqrt(3)) / 2)} mm`,
      },
      {
        stepNumber: 3,
        title: 'Extrude Prism Height',
        description: `Project all three triangle corners vertically upwards by ${p.triHeight} mm. Join visible edges of the triangular prism cleanly.`,
      },
    ],
    metrics: [
      { label: 'Circular Disc', value: `Ø${p.discDia} × ${p.discHeight} mm` },
      { label: 'Triangular Prism', value: `Edge ${p.triEdge}, H ${p.triHeight} mm` },
      { label: 'Total Height', value: `${p.discHeight + p.triHeight} mm` },
      { label: 'Scale Mode', value: p.useIsoScale ? 'Iso Proj (0.8165×)' : 'Iso View (1.0×)' },
    ],
  };
}

export interface LineQASolution {
  A3D: Vec3;
  B3D: Vec3;
  aPrime: Vec2;
  bPrime: Vec2;
  b1Prime: Vec2;
  b2Prime: Vec2;
  a: Vec2;
  b: Vec2;
  b1: Vec2;
  b2: Vec2;
  a0X: number;
  b0X: number;
  a0b0: number;
  fvLength: number;
  tvLength: number;
  theta: number;
  phi: number;
  alpha: number;
  beta: number;
  effectiveTL: number;
  wasClamped: boolean;
  // Traces
  hPrimeX: number | null;
  ht: Vec2 | null;
  hPrimeHTDist: number | null;
  ht3D: Vec3 | null;
  vX: number | null;
  vt: Vec2 | null;
  vVTDist: number | null;
  vt3D: Vec3 | null;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule1QA1(p: Module1QA1Params): LineQASolution {
  const dy = p.hB - p.hA;
  const dz = p.dB - p.dA;
  const minTL = Math.hypot(dy, dz) + 2;
  const wasClamped = p.trueLength < minTL;
  const TL = Math.max(minTL, p.trueLength);
  const dx = Math.sqrt(Math.max(0.01, TL * TL - dy * dy - dz * dz));

  // Position a0 slightly left-of-center so both backwards traces and rightwards loci fit comfortably
  const x0 = -10;
  const A3D: Vec3 = { x: x0, y: p.hA, z: p.dA };
  const B3D: Vec3 = { x: x0 + dx, y: p.hB, z: p.dB };

  // 2D coordinates (+y above XY, -y below XY)
  const aPrime: Vec2 = { x: x0, y: p.hA };
  const bPrime: Vec2 = { x: x0 + dx, y: p.hB };

  const a: Vec2 = { x: x0, y: -p.dA };
  const b: Vec2 = { x: x0 + dx, y: -p.dB };

  const tvLen = Math.hypot(dx, dz);
  const fvLen = Math.hypot(dx, dy);

  const theta = Math.atan2(dy, tvLen) * RAD2DEG;
  const phi = Math.atan2(dz, fvLen) * RAD2DEG;
  const alpha = Math.atan2(dy, dx) * RAD2DEG;
  const beta = Math.atan2(dz, dx) * RAD2DEG;

  const dxTheta = Math.sqrt(Math.max(0.01, TL * TL - dy * dy)); // = tvLen
  const b1Prime: Vec2 = { x: x0 + dxTheta, y: p.hB };
  const b1: Vec2 = { x: x0 + dxTheta, y: -p.dA };

  const dxPhi = Math.sqrt(Math.max(0.01, TL * TL - dz * dz)); // = fvLen
  const b2: Vec2 = { x: x0 + dxPhi, y: -p.dB };
  const b2Prime: Vec2 = { x: x0 + dxPhi, y: p.hA };

  // Traces
  let hPrimeX: number | null = null;
  let ht: Vec2 | null = null;
  let hPrimeHTDist: number | null = null;
  let ht3D: Vec3 | null = null;

  if (Math.abs(dy) > 0.2) {
    const tH = -p.hA / dy;
    hPrimeX = x0 + tH * dx;
    const zH = p.dA + tH * dz;
    ht = { x: hPrimeX, y: -zH }; // -zH > 0 means above XY (behind VP)
    hPrimeHTDist = Math.abs(zH);
    ht3D = { x: hPrimeX, y: 0, z: zH };
  }

  let vX: number | null = null;
  let vt: Vec2 | null = null;
  let vVTDist: number | null = null;
  let vt3D: Vec3 | null = null;

  if (Math.abs(dz) > 0.2) {
    const tV = -p.dA / dz;
    vX = x0 + tV * dx;
    const yV = p.hA + tV * dy;
    vt = { x: vX, y: yV };
    vVTDist = Math.abs(yV);
    vt3D = { x: vX, y: yV, z: 0 };
  }

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw XY Line, Mark End A & 4 Locus Lines',
      description: `Mark a' (${p.hA} mm above XY) and a (${p.dA} mm below XY) on projector a₀. Draw horizontal locus lines: locus of a' FV (${p.hA} mm), locus of b' FV (${p.hB} mm), locus of a TV (${p.dA} mm), and locus of b TV (${p.dB} mm).`,
    },
    {
      stepNumber: 2,
      title: `Cut TL = ${round1(TL)} mm on Locus of b' FV → θ & TVL`,
      description: `With center a' and radius TL = ${round1(TL)} mm, cut locus of b' FV at b₁'. Join a'b₁' (θ = ${round1(theta)}°). Project b₁' vertically down to locus of a TV to get b₁ (TVL = ab₁ = ${round1(tvLen)} mm).`,
      formula: `θ = ${round1(theta)}°, TVL = ab₁ = ${round1(tvLen)} mm`,
    },
    {
      stepNumber: 3,
      title: `Cut TL = ${round1(TL)} mm on Locus of b TV → φ & FVL`,
      description: `With center a and radius TL = ${round1(TL)} mm, cut locus of b TV at b₂. Join ab₂ (φ = ${round1(phi)}°). Project b₂ vertically up to locus of a' FV to get b₂' (FVL = a'b₂' = ${round1(fvLen)} mm).`,
      formula: `φ = ${round1(phi)}°, FVL = a'b₂' = ${round1(fvLen)} mm`,
    },
    {
      stepNumber: 4,
      title: 'Swing Arcs for b\' & b and Join FVL (a\'b\') & TVL (ab)',
      description: `Swing center a radius ab₁ to meet locus of b TV at b. Swing center a' radius a'b₂' to meet locus of b' FV at b'. Join a'b' (α = ${round1(alpha)}°) and ab (β = ${round1(beta)}°).`,
      formula: `α = ${round1(alpha)}°, β = ${round1(beta)}°`,
    },
    {
      stepNumber: 5,
      title: 'Extend Views Backwards to Locate Traces (HT & VT)',
      description: `Extend Front View b'a' backwards to meet XY at h', then project vertically to meet extended Top View ba at HT (${hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : '—'}). Extend Top View ba to meet XY at v, then project vertically to meet extended Front View b'a' at VT (${vVTDist !== null ? `${round1(vVTDist)} mm` : '—'}).`,
      formula: `h'HT = ${hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : '—'}, vVT = ${vVTDist !== null ? `${round1(vVTDist)} mm` : '—'}`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'θ (to HP)', value: `${round1(theta)}°` },
    { label: 'α (FVL angle)', value: `${round1(alpha)}°` },
    { label: 'φ (to VP)', value: `${round1(phi)}°` },
    { label: 'β (TVL angle)', value: `${round1(beta)}°` },
    { label: 'TVL (ab = ab₁)', value: `${round1(tvLen)} mm` },
    { label: 'FVL (a\'b\' = a\'b₂\')', value: `${round1(fvLen)} mm` },
    { label: 'vVT', value: vVTDist !== null ? `${round1(vVTDist)} mm` : 'Parallel to VP' },
    { label: 'h\'HT', value: hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : 'Parallel to HP' },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    b1Prime,
    b2Prime,
    a,
    b,
    b1,
    b2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    fvLength: fvLen,
    tvLength: tvLen,
    theta,
    phi,
    alpha,
    beta,
    effectiveTL: TL,
    wasClamped,
    hPrimeX,
    ht,
    hPrimeHTDist,
    ht3D,
    vX,
    vt,
    vVTDist,
    vt3D,
    steps,
    metrics,
  };
}

export function solveModule1QA3(p: Module1QA3Params): LineQASolution {
  const TL = Math.max(20, p.trueLength);
  let tvLen = Math.min(TL - 1, Math.max(10, p.tvLength));
  let fvLen = Math.min(TL - 1, Math.max(10, p.fvLength));

  // Enforce valid 3D line triangle inequality: tvLen^2 + fvLen^2 > TL^2
  let wasClamped = false;
  if (tvLen * tvLen + fvLen * fvLen <= TL * TL + 1) {
    wasClamped = true;
    const minFv = Math.sqrt(Math.max(1, TL * TL - tvLen * tvLen + 4));
    fvLen = Math.min(TL - 0.5, minFv);
  }

  const dy = Math.sqrt(Math.max(0.01, TL * TL - tvLen * tvLen));
  const dz = Math.sqrt(Math.max(0.01, TL * TL - fvLen * fvLen));
  const dx = Math.sqrt(Math.max(0.01, TL * TL - dy * dy - dz * dz));

  const hB = p.hA + dy;
  const dB = p.dA + dz;

  // Position a0 slightly left of center so both VT/HT and right-side loci fit neatly
  const x0 = -28;
  const A3D: Vec3 = { x: x0, y: p.hA, z: p.dA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: dB };

  // 2D coordinates (+y above XY, -y below XY)
  const aPrime: Vec2 = { x: x0, y: p.hA };
  const bPrime: Vec2 = { x: x0 + dx, y: hB };
  const a: Vec2 = { x: x0, y: -p.dA };
  const b: Vec2 = { x: x0 + dx, y: -dB };

  const theta = Math.atan2(dy, tvLen) * RAD2DEG;
  const phi = Math.atan2(dz, fvLen) * RAD2DEG;
  const alpha = Math.atan2(dy, dx) * RAD2DEG;
  const beta = Math.atan2(dz, dx) * RAD2DEG;

  const b1Prime: Vec2 = { x: x0 + tvLen, y: hB };
  const b1: Vec2 = { x: x0 + tvLen, y: -p.dA };

  const b2Prime: Vec2 = { x: x0 + fvLen, y: p.hA };
  const b2: Vec2 = { x: x0 + fvLen, y: -dB };

  // Traces
  let hPrimeX: number | null = null;
  let ht: Vec2 | null = null;
  let hPrimeHTDist: number | null = null;
  let ht3D: Vec3 | null = null;

  if (Math.abs(dy) > 0.2) {
    const tH = -p.hA / dy;
    hPrimeX = x0 + tH * dx;
    const zH = p.dA + tH * dz;
    ht = { x: hPrimeX, y: -zH };
    hPrimeHTDist = Math.abs(zH);
    ht3D = { x: hPrimeX, y: 0, z: zH };
  }

  let vX: number | null = null;
  let vt: Vec2 | null = null;
  let vVTDist: number | null = null;
  let vt3D: Vec3 | null = null;

  if (Math.abs(dz) > 0.2) {
    const tV = -p.dA / dz;
    vX = x0 + tV * dx;
    const yV = p.hA + tV * dy;
    vt = { x: vX, y: yV };
    vVTDist = Math.abs(yV);
    vt3D = { x: vX, y: yV, z: 0 };
  }

  const aOnHPNote = p.hA === 0 ? 'on XY (on HP)' : `${round1(p.hA)} mm above XY`;
  const vtPosNote =
    vt && vt.y < -0.05 ? 'below XY' : vt && vt.y > 0.05 ? 'above XY' : 'on XY';

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: `Draw XY Line & Mark End A (${aOnHPNote})`,
      description: `Mark a' ${aOnHPNote} and a (${round1(p.dA)} mm below XY) on projector a₀. Draw horizontal locus lines through a' (locus of a' FV) and a (locus of a TV).`,
    },
    {
      stepNumber: 2,
      title: `Draw TVL = ab₁ = ${round1(tvLen)} mm & Cut TL = ${round1(TL)} mm → b₁'`,
      description: `Mark b₁ on locus of a TV at distance TVL = ${round1(tvLen)} mm from a. Draw a vertical projector upward from b₁ and cut an arc of center a' and radius TL = ${round1(TL)} mm to get b₁' (θ = ${round1(theta)}°). Draw horizontal locus of b' FV.`,
      formula: `θ = ${round1(theta)}°, b' above XY = ${round1(hB)} mm`,
    },
    {
      stepNumber: 3,
      title: `Draw FVL = a'b₂' = ${round1(fvLen)} mm & Cut TL = ${round1(TL)} mm → b₂`,
      description: `Mark b₂' on locus of a' FV at distance FVL = ${round1(fvLen)} mm from a'. Draw a vertical projector downward from b₂' and cut an arc of center a and radius TL = ${round1(TL)} mm to get b₂ (φ = ${round1(phi)}°). Draw horizontal locus of b TV.`,
      formula: `φ = ${round1(phi)}°, b below XY = ${round1(dB)} mm`,
    },
    {
      stepNumber: 4,
      title: "Swing Arcs for b' & b and Join FVL (a'b') & TVL (ab)",
      description: `Swing center a' radius a'b₂' (${round1(fvLen)} mm) to cut locus of b' FV at b'. Swing center a radius ab₁ (${round1(tvLen)} mm) to cut locus of b TV at b. Join a'b' (α = ${round1(alpha)}°) and ab (β = ${round1(beta)}°).`,
      formula: `α = ${round1(alpha)}°, β = ${round1(beta)}°, a₀b₀ = ${round1(dx)} mm`,
    },
    {
      stepNumber: 5,
      title: 'Locate Traces (HT & VT)',
      description: `Where b'a' meets XY gives h' (${p.hA === 0 ? "coincides with a'" : 'left of a₀'}), projecting to HT on ba (${hPrimeHTDist !== null ? `h'HT = ${round1(hPrimeHTDist)} mm` : '—'}). Extend ba backwards to meet XY at v, then project vertically to meet extended b'a' at VT (${vVTDist !== null ? `vVT = ${round1(vVTDist)} mm ${vtPosNote}` : '—'}).`,
      formula: `h'HT = ${hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : '—'}, vVT = ${vVTDist !== null ? `${round1(vVTDist)} mm` : '—'}`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'θ (to HP)', value: `${round1(theta)}°` },
    { label: 'α (FVL angle)', value: `${round1(alpha)}°` },
    { label: 'φ (to VP)', value: `${round1(phi)}°` },
    { label: 'β (TVL angle)', value: `${round1(beta)}°` },
    { label: 'a₀b₀', value: `${round1(dx)} mm` },
    { label: 'vVT', value: vVTDist !== null ? `${round1(vVTDist)} mm ${vtPosNote}` : 'Parallel to VP' },
    { label: "h'HT", value: hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : 'Parallel to HP' },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    b1Prime,
    b2Prime,
    a,
    b,
    b1,
    b2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    fvLength: fvLen,
    tvLength: tvLen,
    theta,
    phi,
    alpha,
    beta,
    effectiveTL: TL,
    wasClamped,
    hPrimeX,
    ht,
    hPrimeHTDist,
    ht3D,
    vX,
    vt,
    vVTDist,
    vt3D,
    steps,
    metrics,
  };
}

export function solveModule1QA4(p: Module1QA4Params): LineQASolution {
  const dx = Math.max(10, p.m0n0);
  const wasClamped = p.fvLength <= dx + 1;
  const fvLen = Math.max(dx + 2, p.fvLength);
  const dy = Math.sqrt(Math.max(0.01, fvLen * fvLen - dx * dx));
  const dz = p.dN - p.dM;

  const hN = p.hM + dy;
  const TL = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const tvLen = Math.hypot(dx, dz);

  // Position m0 at -58 so right-side dimensions and locus labels stay well inside viewBox
  const x0 = -58;
  const A3D: Vec3 = { x: x0, y: p.hM, z: p.dM };
  const B3D: Vec3 = { x: x0 + dx, y: hN, z: p.dN };

  const aPrime: Vec2 = { x: x0, y: p.hM };
  const bPrime: Vec2 = { x: x0 + dx, y: hN };
  const a: Vec2 = { x: x0, y: -p.dM };
  const b: Vec2 = { x: x0 + dx, y: -p.dN };

  const theta = Math.atan2(dy, tvLen) * RAD2DEG;
  const phi = Math.atan2(dz, fvLen) * RAD2DEG;
  const alpha = Math.atan2(dy, dx) * RAD2DEG;
  const beta = Math.atan2(dz, dx) * RAD2DEG;

  const b1Prime: Vec2 = { x: x0 + tvLen, y: hN };
  const b1: Vec2 = { x: x0 + tvLen, y: -p.dM };

  const b2Prime: Vec2 = { x: x0 + fvLen, y: p.hM };
  const b2: Vec2 = { x: x0 + fvLen, y: -p.dN };

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw XY Line, Mark End M & Given Loci',
      description: `Mark m' (${round1(p.hM)} mm above XY) and m (${round1(p.dM)} mm below XY) on projector m₀. Draw horizontal locus lines through m' (locus of m' FV), m (locus of m TV), and at ${round1(p.dN)} mm below XY (locus of n TV).`,
    },
    {
      stepNumber: 2,
      title: `Locate End Projector n₀ (m₀n₀ = ${round1(dx)} mm) & TVL (mn)`,
      description: `Measure m₀n₀ = ${round1(dx)} mm along XY and draw vertical end projector n₀. Where it cuts locus of n TV gives n. Join mn (TVL = ${round1(tvLen)} mm, β = ${round1(beta)}°).`,
      formula: `TVL = mn = ${round1(tvLen)} mm, β = ${round1(beta)}°`,
    },
    {
      stepNumber: 3,
      title: `Cut FVL = m'n' = ${round1(fvLen)} mm on Projector n₀`,
      description: `With center m' and radius FVL = ${round1(fvLen)} mm, cut projector n₀ above XY at n'. Join m'n' (α = ${round1(alpha)}°) and draw locus of n' FV (${round1(hN)} mm above XY). Mark n₂' on locus of m' FV at distance FVL = ${round1(fvLen)} mm.`,
      formula: `α = ${round1(alpha)}°, n' above XY = ${round1(hN)} mm`,
    },
    {
      stepNumber: 4,
      title: `Project n₂' Down to Locus of n TV → TL (mn₂) & φ`,
      description: `Project vertically downward from n₂' to meet locus of n TV at n₂. Join mn₂ to obtain True Length (TL = ${round1(TL)} mm) and inclination to VP (φ = ${round1(phi)}°).`,
      formula: `TL = mn₂ = ${round1(TL)} mm, φ = ${round1(phi)}°`,
    },
    {
      stepNumber: 5,
      title: `Cut TL = ${round1(TL)} mm on Locus of n' FV → n₁', θ & Check n₁`,
      description: `With center m' and radius TL = mn₂ (${round1(TL)} mm), cut locus of n' FV at n₁'. Join m'n₁' (θ = ${round1(theta)}°). Project n₁' vertically down to locus of m TV at n₁; swinging arc mn₁ confirms TVL = mn = ${round1(tvLen)} mm.`,
      formula: `TL = m'n₁' = ${round1(TL)} mm, θ = ${round1(theta)}°`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: "TL (mn₂ = m'n₁')", value: `${round1(TL)} mm` },
    { label: 'TVL (mn = mn₁)', value: `${round1(tvLen)} mm` },
    { label: "FVL (m'n' = m'n₂')", value: `${round1(fvLen)} mm` },
    { label: 'm₀n₀', value: `${round1(dx)} mm` },
    { label: 'θ (to HP)', value: `${round1(theta)}°` },
    { label: 'α (FVL angle)', value: `${round1(alpha)}°` },
    { label: 'φ (to VP)', value: `${round1(phi)}°` },
    { label: 'β (TVL angle)', value: `${round1(beta)}°` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    b1Prime,
    b2Prime,
    a,
    b,
    b1,
    b2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    fvLength: fvLen,
    tvLength: tvLen,
    theta,
    phi,
    alpha,
    beta,
    effectiveTL: TL,
    wasClamped,
    hPrimeX: null,
    ht: null,
    hPrimeHTDist: null,
    ht3D: null,
    vX: null,
    vt: null,
    vVTDist: null,
    vt3D: null,
    steps,
    metrics,
  };
}

export interface TrapezoidSolution {
  A3D: Vec3;
  B3D: Vec3;
  aPrime: Vec2;
  bPrime: Vec2;
  a: Vec2;
  b: Vec2;
  A1: Vec2;
  B1: Vec2;
  A2: Vec2;
  B2: Vec2;
  a0X: number;
  b0X: number;
  a0b0: number;
  hA: number;
  hB: number;
  dA: number;
  dB: number;
  tvLength: number;
  fvLength: number;
  trueLength: number;
  theta: number;
  phi: number;
  alpha: number;
  beta: number;
  hPrimeX: number | null;
  ht: Vec2 | null;
  ht3D: Vec3 | null;
  hPrimeHTDist: number | null;
  vX: number | null;
  vt: Vec2 | null;
  vt3D: Vec3 | null;
  vVTDist: number | null;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule1QA5(p: Module1QA5Params): TrapezoidSolution {
  const tvLen = Math.max(25, p.tvLength);
  const betaRad = p.beta * DEG2RAD;
  const alphaRad = p.alpha * DEG2RAD;

  const dx = tvLen * Math.cos(betaRad);
  const dz = tvLen * Math.sin(betaRad);
  const dy = dx * Math.tan(alphaRad);
  const fvLen = Math.hypot(dx, dy);
  const TL = Math.hypot(tvLen, dy);

  const hA = p.hA;
  const hB = hA + dy;
  const dA = p.dA;
  const dB = dA + dz;

  const x0 = -12;
  const A3D: Vec3 = { x: x0, y: hA, z: dA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: dB };

  const aPrime: Vec2 = { x: x0, y: hA };
  const bPrime: Vec2 = { x: x0 + dx, y: hB };
  const a: Vec2 = { x: x0, y: -dA };
  const b: Vec2 = { x: x0 + dx, y: -dB };

  // Perpendicular outward unit normals in 2D math coords (+y up, -y down)
  // TV line goes (dx, -dz): down-left normal is (-dz/tvLen, -dx/tvLen)
  const nTV: Vec2 = { x: -dz / tvLen, y: -dx / tvLen };
  const A1: Vec2 = { x: a.x + hA * nTV.x, y: a.y + hA * nTV.y };
  const B1: Vec2 = { x: b.x + hB * nTV.x, y: b.y + hB * nTV.y };

  // FV line goes (dx, +dy): up-left normal is (-dy/fvLen, dx/fvLen)
  const nFV: Vec2 = { x: -dy / fvLen, y: dx / fvLen };
  const A2: Vec2 = { x: aPrime.x + dA * nFV.x, y: aPrime.y + dA * nFV.y };
  const B2: Vec2 = { x: bPrime.x + dB * nFV.x, y: bPrime.y + dB * nFV.y };

  const theta = Math.atan2(dy, tvLen) * RAD2DEG;
  const phi = Math.atan2(dz, fvLen) * RAD2DEG;

  // Traces (both lie above XY when hA/dy > dA/dz)
  let hPrimeX: number | null = null;
  let ht: Vec2 | null = null;
  let ht3D: Vec3 | null = null;
  let hPrimeHTDist: number | null = null;

  if (Math.abs(dy) > 0.2) {
    const tH = -hA / dy;
    hPrimeX = x0 + tH * dx;
    const zH = dA + tH * dz;
    ht = { x: hPrimeX, y: -zH };
    ht3D = { x: hPrimeX, y: 0, z: zH };
    hPrimeHTDist = Math.abs(zH);
  }

  let vX: number | null = null;
  let vt: Vec2 | null = null;
  let vt3D: Vec3 | null = null;
  let vVTDist: number | null = null;

  if (Math.abs(dz) > 0.2) {
    const tV = -dA / dz;
    vX = x0 + tV * dx;
    const yV = hA + tV * dy;
    vt = { x: vX, y: yV };
    vt3D = { x: vX, y: yV, z: 0 };
    vVTDist = Math.abs(yV);
  }

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw XY Line & Locate End A (a\', a) on Projector a₀',
      description: `Mark a' (${round1(hA)} mm above XY) and a (${round1(dA)} mm below XY) on vertical projector a₀.`,
    },
    {
      stepNumber: 2,
      title: `Draw Top View ab (TVL = ${round1(tvLen)} mm) at β = ${round1(p.beta)}° to XY`,
      description: `From a, draw TVL = ab = ${round1(tvLen)} mm inclined at ${round1(p.beta)}° below XY. Erect vertical end projector b₀ upward from b.`,
      formula: `a₀b₀ = ${round1(dx)} mm, b below XY = ${round1(dB)} mm`,
    },
    {
      stepNumber: 3,
      title: `Draw Front View a'b' (FVL = ${round1(fvLen)} mm) at α = ${round1(p.alpha)}°`,
      description: `From a', draw Front View a'b' at α = ${round1(p.alpha)}° above XY to meet end projector b₀ at b' (${round1(hB)} mm above XY).`,
      formula: `FVL = a'b' = ${round1(fvLen)} mm`,
    },
    {
      stepNumber: 4,
      title: 'Build Trapezoids → TL = A₁B₁ = A₂B₂ & Angles θ, φ',
      description: `Perpendicular to ab, mark aA₁ = ${round1(hA)} mm and bB₁ = ${round1(hB)} mm; join A₁B₁ (TL = ${round1(TL)} mm, θ = ${round1(theta)}°). Perpendicular to a'b', mark a'A₂ = ${round1(dA)} mm and b'B₂ = ${round1(dB)} mm; join A₂B₂ (TL = ${round1(TL)} mm, φ = ${round1(phi)}°).`,
      formula: `TL = A₁B₁ = A₂B₂ = ${round1(TL)} mm`,
    },
    {
      stepNumber: 5,
      title: 'Extend Lines Backwards to Verify Traces (HT & VT)',
      description: `Extended B₁A₁ and ba meet at HT directly above h' (${hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : '—'}). Extended B₂A₂ and b'a' meet at VT directly above v (${vVTDist !== null ? `${round1(vVTDist)} mm` : '—'}).`,
      formula: `h'HT = ${hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : '—'}, vVT = ${vVTDist !== null ? `${round1(vVTDist)} mm` : '—'}`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'TL (A₁B₁ = A₂B₂)', value: `${round1(TL)} mm` },
    { label: "FVL (a'b')", value: `${round1(fvLen)} mm` },
    { label: 'TVL (ab)', value: `${round1(tvLen)} mm` },
    { label: 'θ (to HP)', value: `${round1(theta)}°` },
    { label: 'φ (to VP)', value: `${round1(phi)}°` },
    { label: 'α (FVL angle)', value: `${round1(p.alpha)}°` },
    { label: 'β (TVL angle)', value: `${round1(p.beta)}°` },
    { label: "h'HT / vVT", value: `${round1(hPrimeHTDist ?? 0)} / ${round1(vVTDist ?? 0)} mm` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    a,
    b,
    A1,
    B1,
    A2,
    B2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    hA,
    hB,
    dA,
    dB,
    tvLength: tvLen,
    fvLength: fvLen,
    trueLength: TL,
    theta,
    phi,
    alpha: p.alpha,
    beta: p.beta,
    hPrimeX,
    ht,
    ht3D,
    hPrimeHTDist,
    vX,
    vt,
    vt3D,
    vVTDist,
    steps,
    metrics,
  };
}

export function solveModule1QA6(p: Module1QA6Params): TrapezoidSolution {
  const dx = Math.max(20, p.a0b0);
  const hA = p.hA;
  const hB = p.hB;
  const zA = p.dA; // + in front of VP (below XY)
  const zB = -p.dBBehind; // - behind VP (above XY)

  const dy = hB - hA;
  const dz = zB - zA; // negative when going from Q1 to Q2

  const fvLen = Math.hypot(dx, dy);
  const tvLen = Math.hypot(dx, dz);
  const TL = Math.sqrt(dx * dx + dy * dy + dz * dz);

  const x0 = -16;
  const A3D: Vec3 = { x: x0, y: hA, z: zA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: zB };

  const aPrime: Vec2 = { x: x0, y: hA };
  const bPrime: Vec2 = { x: x0 + dx, y: hB };
  const a: Vec2 = { x: x0, y: -zA }; // below XY
  const b: Vec2 = { x: x0 + dx, y: -zB }; // above XY

  // Top view vector a->b is (dx, -dz) where -dz > 0 (goes up-right).
  // Down-right outward unit normal: (-dz/tvLen, -dx/tvLen)
  const nTV: Vec2 = { x: -dz / tvLen, y: -dx / tvLen };
  const A1: Vec2 = { x: a.x + hA * nTV.x, y: a.y + hA * nTV.y };
  const B1: Vec2 = { x: b.x + hB * nTV.x, y: b.y + hB * nTV.y };

  // Front view vector a'->b' is (dx, dy).
  // Up-left unit normal: (-dy/fvLen, dx/fvLen).
  // Because zA > 0 and zB < 0, A2 goes up-left and B2 goes DOWN-RIGHT (bowtie crossing at VT!)
  const nFV: Vec2 = { x: -dy / fvLen, y: dx / fvLen };
  const A2: Vec2 = { x: aPrime.x + zA * nFV.x, y: aPrime.y + zA * nFV.y };
  const B2: Vec2 = { x: bPrime.x + zB * nFV.x, y: bPrime.y + zB * nFV.y };

  const theta = Math.atan2(Math.abs(dy), tvLen) * RAD2DEG;
  const phi = Math.atan2(Math.abs(dz), fvLen) * RAD2DEG;
  const alpha = Math.atan2(Math.abs(dy), dx) * RAD2DEG;
  const beta = Math.atan2(Math.abs(dz), dx) * RAD2DEG;

  // Traces
  let hPrimeX: number | null = null;
  let ht: Vec2 | null = null;
  let ht3D: Vec3 | null = null;
  let hPrimeHTDist: number | null = null;

  if (Math.abs(dy) > 0.2) {
    const tH = -hA / dy;
    hPrimeX = x0 + tH * dx;
    const zH = zA + tH * dz;
    ht = { x: hPrimeX, y: -zH };
    ht3D = { x: hPrimeX, y: 0, z: zH };
    hPrimeHTDist = Math.abs(zH);
  }

  let vX: number | null = null;
  let vt: Vec2 | null = null;
  let vt3D: Vec3 | null = null;
  let vVTDist: number | null = null;

  if (Math.abs(dz) > 0.2) {
    const tV = -zA / dz;
    vX = x0 + tV * dx;
    const yV = hA + tV * dy;
    vt = { x: vX, y: yV };
    vt3D = { x: vX, y: yV, z: 0 };
    vVTDist = Math.abs(yV);
  }

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw XY Line, Projectors (a₀b₀) & Plot Ends A (Q1) and B (Q2)',
      description: `Mark a' (${round1(hA)} mm above XY) & a (${round1(zA)} mm below XY) on a₀. At a₀b₀ = ${round1(dx)} mm, mark b' (${round1(hB)} mm above XY) & b (${round1(p.dBBehind)} mm above XY, since B is behind VP).`,
    },
    {
      stepNumber: 2,
      title: 'Join FVL (a\'b\') & TVL (ab Crossing XY at v)',
      description: `Join a'b' (FVL = ${round1(fvLen)} mm, α = ${round1(alpha)}°) and ab (TVL = ${round1(tvLen)} mm, β = ${round1(beta)}°). Because a is below XY and b is above XY, Top View ab crosses XY at v.`,
      formula: `FVL = ${round1(fvLen)} mm, TVL = ${round1(tvLen)} mm`,
    },
    {
      stepNumber: 3,
      title: `Construct TV Trapezoid (A₁B₁) → TL = ${round1(TL)} mm & θ`,
      description: `Perpendicular to ab on the same side (down-right), erect aA₁ = ${round1(hA)} mm and bB₁ = ${round1(hB)} mm. Join A₁B₁ to find True Length (TL = ${round1(TL)} mm) and inclination to HP (θ = ${round1(theta)}°).`,
      formula: `TL = A₁B₁ = ${round1(TL)} mm, θ = ${round1(theta)}°`,
    },
    {
      stepNumber: 4,
      title: 'Construct Opposite-Side FV Trapezoid (A₂B₂) → VT & φ',
      description: `Since a and b lie on opposite sides of XY, draw perpendiculars on opposite sides of a'b': a'A₂ = ${round1(zA)} mm (up-left) and b'B₂ = ${round1(p.dBBehind)} mm (down-right). Join A₂B₂ — it crosses a'b' directly at VT (${vVTDist !== null ? `vVT = ${round1(vVTDist)} mm` : '—'}) with φ = ${round1(phi)}°.`,
      formula: `TL = A₂B₂ = ${round1(TL)} mm, φ = ${round1(phi)}°, vVT = ${vVTDist !== null ? `${round1(vVTDist)} mm` : '—'}`,
    },
    {
      stepNumber: 5,
      title: 'Extend B₁A₁ & ba Backwards to Locate HT',
      description: `Extend b'a' backwards to meet XY at h'. Project vertically down to meet the intersection of extended ba and B₁A₁ at HT (${hPrimeHTDist !== null ? `h'HT = ${round1(hPrimeHTDist)} mm below XY` : '—'}).`,
      formula: `h'HT = ${hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm` : '—'}`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: "FVL (a'b')", value: `${round1(fvLen)} mm` },
    { label: 'TVL (ab)', value: `${round1(tvLen)} mm` },
    { label: 'TL (A₁B₁ = A₂B₂)', value: `${round1(TL)} mm` },
    { label: 'θ / α', value: `${round1(theta)}° / ${round1(alpha)}°` },
    { label: 'φ / β', value: `${round1(phi)}° / ${round1(beta)}°` },
    { label: 'vVT', value: vVTDist !== null ? `${round1(vVTDist)} mm above XY` : '—' },
    { label: "h'HT", value: hPrimeHTDist !== null ? `${round1(hPrimeHTDist)} mm below XY` : '—' },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    a,
    b,
    A1,
    B1,
    A2,
    B2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    hA,
    hB,
    dA: zA,
    dB: p.dBBehind,
    tvLength: tvLen,
    fvLength: fvLen,
    trueLength: TL,
    theta,
    phi,
    alpha,
    beta,
    hPrimeX,
    ht,
    ht3D,
    hPrimeHTDist,
    vX,
    vt,
    vt3D,
    vVTDist,
    steps,
    metrics,
  };
}

export function solveModule1QA7(p: Module1QA7Params): TrapezoidSolution {
  const dx = Math.max(30, p.a0b0);
  const hA = p.hA; // + above HP (above XY)
  const zA = p.dA; // + in front of VP (below XY)
  const hB = -p.hBBelow; // - below HP (below XY)
  const zB = -p.dBBehind; // - behind VP (above XY)

  const dy = hB - hA; // negative
  const dz = zB - zA; // negative

  const fvLen = Math.hypot(dx, dy);
  const tvLen = Math.hypot(dx, dz);
  const TL = Math.sqrt(dx * dx + dy * dy + dz * dz);

  const x0 = -dx / 2;
  const A3D: Vec3 = { x: x0, y: hA, z: zA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: zB };

  const aPrime: Vec2 = { x: x0, y: hA }; // above XY
  const bPrime: Vec2 = { x: x0 + dx, y: hB }; // below XY
  const a: Vec2 = { x: x0, y: -zA }; // below XY
  const b: Vec2 = { x: x0 + dx, y: -zB }; // above XY

  // Top view vector a->b is (dx, -dz) going up-right.
  // Normal (-dz/tvLen, -dx/tvLen) points down-right for hA > 0 and UP-LEFT for hB < 0 -> crosses ab at HT!
  const nTV: Vec2 = { x: -dz / tvLen, y: -dx / tvLen };
  const A1: Vec2 = { x: a.x + hA * nTV.x, y: a.y + hA * nTV.y };
  const B1: Vec2 = { x: b.x + hB * nTV.x, y: b.y + hB * nTV.y };

  // Front view vector a'->b' is (dx, dy) going down-right.
  // Normal (-dy/fvLen, dx/fvLen) points up-right for zA > 0 and DOWN-LEFT for zB < 0 -> crosses a'b' at VT!
  const nFV: Vec2 = { x: -dy / fvLen, y: dx / fvLen };
  const A2: Vec2 = { x: aPrime.x + zA * nFV.x, y: aPrime.y + zA * nFV.y };
  const B2: Vec2 = { x: bPrime.x + zB * nFV.x, y: bPrime.y + zB * nFV.y };

  const theta = Math.atan2(Math.abs(dy), tvLen) * RAD2DEG;
  const phi = Math.atan2(Math.abs(dz), fvLen) * RAD2DEG;
  const alpha = Math.atan2(Math.abs(dy), dx) * RAD2DEG;
  const beta = Math.atan2(Math.abs(dz), dx) * RAD2DEG;

  // Traces (both between a0 and b0!)
  const tH = -hA / dy;
  const hPrimeX = x0 + tH * dx;
  const zH = zA + tH * dz;
  const ht: Vec2 = { x: hPrimeX, y: -zH };
  const ht3D: Vec3 = { x: hPrimeX, y: 0, z: zH };
  const hPrimeHTDist = Math.abs(zH);

  const tV = -zA / dz;
  const vX = x0 + tV * dx;
  const yV = hA + tV * dy;
  const vt: Vec2 = { x: vX, y: yV };
  const vt3D: Vec3 = { x: vX, y: yV, z: 0 };
  const vVTDist = Math.abs(yV);

  const htSide = ht.y >= 0 ? 'above XY' : 'below XY';
  const vtSide = vt.y >= 0 ? 'above XY' : 'below XY';

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw XY Line, Projectors (a₀b₀) & Plot A (Q1) and B (Q3)',
      description: `Mark a' (${round1(hA)} mm above XY) & a (${round1(zA)} mm below XY) on a₀. At a₀b₀ = ${round1(dx)} mm, mark b (${round1(p.dBBehind)} mm above XY) & b' (${round1(p.hBBelow)} mm below XY).`,
    },
    {
      stepNumber: 2,
      title: 'Join FVL (a\'b\') & TVL (ab) — Both Cross XY',
      description: `Join a'b' (FVL = ${round1(fvLen)} mm, α = ${round1(alpha)}°) crossing XY at h', and ab (TVL = ${round1(tvLen)} mm, β = ${round1(beta)}°) crossing XY at v.`,
      formula: `FVL = ${round1(fvLen)} mm, TVL = ${round1(tvLen)} mm`,
    },
    {
      stepNumber: 3,
      title: 'Opposite-Side TV Trapezoid (A₁B₁) → HT & θ',
      description: `Perpendicular to ab on opposite sides, erect aA₁ = ${round1(hA)} mm (down-right) and bB₁ = ${round1(p.hBBelow)} mm (up-left). Join A₁B₁ — it crosses ab directly at HT (${round1(hPrimeHTDist)} mm ${htSide}, above h') with θ = ${round1(theta)}°.`,
      formula: `TL = A₁B₁ = ${round1(TL)} mm, θ = ${round1(theta)}°`,
    },
    {
      stepNumber: 4,
      title: 'Opposite-Side FV Trapezoid (A₂B₂) → VT & φ',
      description: `Perpendicular to a'b' on opposite sides, erect a'A₂ = ${round1(zA)} mm (up-right) and b'B₂ = ${round1(p.dBBehind)} mm (down-left). Join A₂B₂ — it crosses a'b' directly at VT (${round1(vVTDist)} mm ${vtSide}, above v) with φ = ${round1(phi)}°.`,
      formula: `TL = A₂B₂ = ${round1(TL)} mm, φ = ${round1(phi)}°`,
    },
    {
      stepNumber: 5,
      title: 'Verify Vertical Trace Projectors (h\'HT & vVT)',
      description: `Check that HT lies vertically aligned with h' (distance h'HT = ${round1(hPrimeHTDist)} mm ${htSide}) and VT lies vertically aligned with v (distance vVT = ${round1(vVTDist)} mm ${vtSide}).`,
      formula: `h'HT = ${round1(hPrimeHTDist)} mm, vVT = ${round1(vVTDist)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'TL (A₁B₁ = A₂B₂)', value: `${round1(TL)} mm` },
    { label: 'TVL (ab)', value: `${round1(tvLen)} mm` },
    { label: "FVL (a'b')", value: `${round1(fvLen)} mm` },
    { label: 'θ / α', value: `${round1(theta)}° / ${round1(alpha)}°` },
    { label: 'φ / β', value: `${round1(phi)}° / ${round1(beta)}°` },
    { label: "h'HT", value: `${round1(hPrimeHTDist)} mm ${htSide}` },
    { label: 'vVT', value: `${round1(vVTDist)} mm ${vtSide}` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    a,
    b,
    A1,
    B1,
    A2,
    B2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    hA,
    hB: p.hBBelow,
    dA: zA,
    dB: p.dBBehind,
    tvLength: tvLen,
    fvLength: fvLen,
    trueLength: TL,
    theta,
    phi,
    alpha,
    beta,
    hPrimeX,
    ht,
    ht3D,
    hPrimeHTDist,
    vX,
    vt,
    vt3D,
    vVTDist,
    steps,
    metrics,
  };
}

export function solveModule1QA8(p: Module1QA8Params): TrapezoidSolution {
  const hA = Math.max(p.hB + 5, p.hA);
  const hB = Math.max(p.vtAboveHP + 2, p.hB);
  const yVT = p.vtAboveHP;
  const dy = hB - hA; // negative
  const minFVL = Math.abs(dy) + 5;
  const fvLen = Math.max(minFVL, p.fvLength);
  const phiDeg = Math.max(5, Math.min(70, p.phi));
  const phiRad = phiDeg * DEG2RAD;

  const dx = Math.sqrt(Math.max(1, fvLen * fvLen - dy * dy));
  const alpha = Math.atan2(Math.abs(dy), dx) * RAD2DEG;

  // Locate VT along extended a'b' at y = yVT
  const tV = (hA - yVT) / (hA - hB);
  const aPrimeVT = tV * fvLen;
  const bPrimeVT = (tV - 1) * fvLen;

  // Perpendicular distances in front of VP from φ
  const dA = aPrimeVT * Math.tan(phiRad);
  const dB = bPrimeVT * Math.tan(phiRad);
  const dz = dB - dA; // negative

  const tvLen = Math.hypot(dx, dz);
  const TL = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const theta = Math.atan2(Math.abs(dy), tvLen) * RAD2DEG;
  const phi = phiDeg;
  const beta = Math.atan2(Math.abs(dz), dx) * RAD2DEG;

  // Position horizontally so the diagram sits nicely centered (including VT/HT on the right)
  const x0 = -dx * 0.72;
  const A3D: Vec3 = { x: x0, y: hA, z: dA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: dB };

  const aPrime: Vec2 = { x: x0, y: hA };
  const bPrime: Vec2 = { x: x0 + dx, y: hB };
  const a: Vec2 = { x: x0, y: -dA };
  const b: Vec2 = { x: x0 + dx, y: -dB };

  // FV Trapezoid (a'A2, b'B2) up-right perpendicular to a'b' -> A2B2 passes through VT at angle φ
  const nFV: Vec2 = { x: -dy / fvLen, y: dx / fvLen };
  const A2: Vec2 = { x: aPrime.x + dA * nFV.x, y: aPrime.y + dA * nFV.y };
  const B2: Vec2 = { x: bPrime.x + dB * nFV.x, y: bPrime.y + dB * nFV.y };

  // TV Trapezoid (aA1, bB1) up-left perpendicular to ab -> A1B1 passes through HT at angle θ
  const nTV: Vec2 = { x: dz / tvLen, y: dx / tvLen };
  const A1: Vec2 = { x: a.x + hA * nTV.x, y: a.y + hA * nTV.y };
  const B1: Vec2 = { x: b.x + hB * nTV.x, y: b.y + hB * nTV.y };

  // VT on extended a'b' meeting y = yVT
  const vX = x0 + tV * dx;
  const vt: Vec2 = { x: vX, y: yVT };
  const vt3D: Vec3 = { x: vX, y: yVT, z: 0 };
  const vVTDist = Math.abs(yVT);

  // HT on extended a'b' meeting XY (y = 0)
  const tH = hA / (hA - hB);
  const hPrimeX = x0 + tH * dx;
  const zH = dA + tH * dz;
  const ht: Vec2 = { x: hPrimeX, y: -zH };
  const ht3D: Vec3 = { x: hPrimeX, y: 0, z: zH };
  const hPrimeHTDist = Math.abs(zH);
  const htSide = ht.y >= 0 ? 'above XY' : 'below XY';

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw Loci (50, 20, 10 mm) & Plot Front View (a\'b\')',
      description: `Draw XY and loci at ${round1(hA)} mm, ${round1(hB)} mm, and VT locus at ${round1(yVT)} mm above HP. From a' on the ${round1(hA)} mm locus, strike FVL = ${round1(fvLen)} mm to meet the ${round1(hB)} mm locus at b' (a₀b₀ = ${round1(dx)} mm, α = ${round1(alpha)}°).`,
      formula: `a₀b₀ = ${round1(dx)} mm, α = ${round1(alpha)}°`,
    },
    {
      stepNumber: 2,
      title: 'Extend a\'b\' to Locate VT (on 10 mm Locus) & h\' (on XY)',
      description: `Extend a'b' down-right to meet the ${round1(yVT)} mm locus at VT and drop vertically to XY at v. Extend further to meet XY at h'.`,
      formula: `vVT = ${round1(vVTDist)} mm above XY`,
    },
    {
      stepNumber: 3,
      title: `Draw True-Length Ray at φ = ${round1(phi)}° from VT (FV Trapezoid)`,
      description: `From VT draw a line inclined at φ = ${round1(phi)}° to a'b' (up-left). Erect perpendiculars at a' and b' to meet this ray at A₂ and B₂, giving dA = a'A₂ = ${round1(dA)} mm, dB = b'B₂ = ${round1(dB)} mm, and TL = A₂B₂ = ${round1(TL)} mm.`,
      formula: `TL = ${round1(TL)} mm, dA = ${round1(dA)} mm, dB = ${round1(dB)} mm`,
    },
    {
      stepNumber: 4,
      title: 'Transfer Distances to Plot Top View (ab) & HT',
      description: `Mark a (${round1(dA)} mm below XY) on a₀ and b (${round1(dB)} mm below XY) on b₀. Join ab (TVL = ${round1(tvLen)} mm, β = ${round1(beta)}°). Extend ab past v to meet the projector from h' at HT (${round1(hPrimeHTDist)} mm ${htSide}).`,
      formula: `TVL = ${round1(tvLen)} mm, β = ${round1(beta)}°`,
    },
    {
      stepNumber: 5,
      title: 'Verify TV Trapezoid (A₁B₁) → TL & θ',
      description: `Erect perpendiculars to ab up-left: aA₁ = ${round1(hA)} mm and bB₁ = ${round1(hB)} mm. Join A₁B₁ — it extends straight through HT giving TL = ${round1(TL)} mm and θ = ${round1(theta)}°.`,
      formula: `TL = A₁B₁ = ${round1(TL)} mm, θ = ${round1(theta)}°`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'TVL (ab)', value: `${round1(tvLen)} mm` },
    { label: 'TL (A₁B₁ = A₂B₂)', value: `${round1(TL)} mm` },
    { label: "FVL (a'b')", value: `${round1(fvLen)} mm` },
    { label: 'θ / α', value: `${round1(theta)}° / ${round1(alpha)}°` },
    { label: 'φ / β', value: `${round1(phi)}° / ${round1(beta)}°` },
    { label: 'dA / dB (in front VP)', value: `${round1(dA)} / ${round1(dB)} mm` },
    { label: "h'HT", value: `${round1(hPrimeHTDist)} mm ${htSide}` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    a,
    b,
    A1,
    B1,
    A2,
    B2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    hA,
    hB,
    dA,
    dB,
    tvLength: tvLen,
    fvLength: fvLen,
    trueLength: TL,
    theta,
    phi,
    alpha,
    beta,
    hPrimeX,
    ht,
    ht3D,
    hPrimeHTDist,
    vX,
    vt,
    vt3D,
    vVTDist,
    steps,
    metrics,
  };
}

export function solveModule1QA9(p: Module1QA9Params): TrapezoidSolution {
  const fvLen = Math.max(30, p.fvLength);
  const alphaDeg = Math.max(15, Math.min(75, p.alpha));
  const alphaRad = alphaDeg * DEG2RAD;
  const phiDeg = Math.max(10, Math.min(60, p.phi));
  const phiRad = phiDeg * DEG2RAD;

  const dx = fvLen * Math.cos(alphaRad);
  const hB = fvLen * Math.sin(alphaRad); // A is on HP -> hA = 0
  const yVT = Math.max(5, Math.min(hB - 5, p.vtAboveHP));

  // VT lies on a'b' between a' and b'
  const tV = yVT / hB;
  const aPrimeVT = tV * fvLen;
  const bPrimeVT = (1 - tV) * fvLen;

  // Bowtie FV trapezoid at φ gives dA > 0 (in front VP) and dB < 0 (behind VP, Q2)
  const dA = aPrimeVT * Math.tan(phiRad);
  const dBBehind = bPrimeVT * Math.tan(phiRad);
  const zB = -dBBehind;
  const dz = zB - dA; // negative

  const tvLen = Math.hypot(dx, dz);
  const TL = Math.sqrt(dx * dx + hB * hB + dz * dz);
  const theta = Math.atan2(hB, tvLen) * RAD2DEG;
  const beta = Math.atan2(Math.abs(dz), dx) * RAD2DEG;

  const x0 = -dx * 0.55;
  const A3D: Vec3 = { x: x0, y: 0, z: dA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: zB };

  const aPrime: Vec2 = { x: x0, y: 0 }; // on XY (h')
  const bPrime: Vec2 = { x: x0 + dx, y: hB };
  const a: Vec2 = { x: x0, y: -dA }; // below XY (HT = A1)
  const b: Vec2 = { x: x0 + dx, y: dBBehind }; // above XY (Q2)

  // Bowtie FV trapezoid: a'A2 up-left, b'B2 down-right, crossing a'b' at VT at φ
  const nFV: Vec2 = { x: -hB / fvLen, y: dx / fvLen }; // up-left unit normal to a'b'
  const A2: Vec2 = { x: aPrime.x + dA * nFV.x, y: aPrime.y + dA * nFV.y };
  const B2: Vec2 = { x: bPrime.x - dBBehind * nFV.x, y: bPrime.y - dBBehind * nFV.y };

  // TV right-triangle trapezoid (hA = 0 -> A1 = a = HT; bB1 down-right perp to ab)
  const nTV: Vec2 = { x: -dz / tvLen, y: -dx / tvLen };
  const A1: Vec2 = { x: a.x, y: a.y };
  const B1: Vec2 = { x: b.x + hB * nTV.x, y: b.y + hB * nTV.y };

  const vX = x0 + tV * dx;
  const vt: Vec2 = { x: vX, y: yVT };
  const vt3D: Vec3 = { x: vX, y: yVT, z: 0 };
  const vVTDist = yVT;

  const hPrimeX = x0;
  const ht: Vec2 = { x: x0, y: -dA };
  const ht3D: Vec3 = { x: x0, y: 0, z: dA };
  const hPrimeHTDist = dA;

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: `Plot Front View (a'b' = ${round1(fvLen)} mm at α = ${round1(alphaDeg)}°)`,
      description: `Since A is on HP, mark a' on XY (h' = a'). Draw a'b' = ${round1(fvLen)} mm inclined at α = ${round1(alphaDeg)}° to XY, giving hB = ${round1(hB)} mm above HP and a₀b₀ = ${round1(dx)} mm.`,
      formula: `hB = ${round1(hB)} mm, a₀b₀ = ${round1(dx)} mm`,
    },
    {
      stepNumber: 2,
      title: `Mark VT on a'b' (${round1(yVT)} mm above HP)`,
      description: `Draw the VT locus ${round1(yVT)} mm above XY to intersect a'b' directly at VT. Drop vertically to XY to mark v.`,
      formula: `vVT = ${round1(yVT)} mm above XY`,
    },
    {
      stepNumber: 3,
      title: `Draw Bowtie FV Trapezoid (A₂B₂) at φ = ${round1(phiDeg)}°`,
      description: `Through VT draw a line inclined at φ = ${round1(phiDeg)}° to a'b'. Erect perpendiculars at a' (up-left) and b' (down-right) to meet it at A₂ and B₂. This gives TL = A₂B₂ = ${round1(TL)} mm, dA = ${round1(dA)} mm in front of VP, and dB = ${round1(dBBehind)} mm behind VP.`,
      formula: `TL = ${round1(TL)} mm, dA = ${round1(dA)} mm, dB = ${round1(dBBehind)} mm (behind VP)`,
    },
    {
      stepNumber: 4,
      title: 'Plot Top View (ab) Crossing XY at v',
      description: `Mark a (${round1(dA)} mm below XY) on a₀ and b (${round1(dBBehind)} mm above XY) on b₀. Join ab — it crosses XY directly at v with TVL = ${round1(tvLen)} mm and β = ${round1(beta)}°.`,
      formula: `TVL = ab = ${round1(tvLen)} mm, β = ${round1(beta)}°`,
    },
    {
      stepNumber: 5,
      title: 'TV Triangle (aB₁) → Verify TL, θ & HT = a',
      description: `Since A is on HP, A₁ = a = HT (h'HT = ${round1(dA)} mm below XY). Erect bB₁ = ${round1(hB)} mm perpendicular to ab (down-right) and join aB₁ to verify TL = ${round1(TL)} mm and θ = ${round1(theta)}°.`,
      formula: `TL = aB₁ = ${round1(TL)} mm, θ = ${round1(theta)}°, h'HT = ${round1(dA)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'TL (A₁B₁ = A₂B₂)', value: `${round1(TL)} mm` },
    { label: 'TVL (ab)', value: `${round1(tvLen)} mm` },
    { label: "FVL (a'b')", value: `${round1(fvLen)} mm` },
    { label: 'θ / α', value: `${round1(theta)}° / ${round1(alphaDeg)}°` },
    { label: 'φ / β', value: `${round1(phiDeg)}° / ${round1(beta)}°` },
    { label: 'dA / dB', value: `${round1(dA)} front / ${round1(dBBehind)} behind` },
    { label: "h'HT / vVT", value: `${round1(dA)} below / ${round1(yVT)} above` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    a,
    b,
    A1,
    B1,
    A2,
    B2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    hA: 0,
    hB,
    dA,
    dB: dBBehind,
    tvLength: tvLen,
    fvLength: fvLen,
    trueLength: TL,
    theta,
    phi: phiDeg,
    alpha: alphaDeg,
    beta,
    hPrimeX,
    ht,
    ht3D,
    hPrimeHTDist,
    vX,
    vt,
    vt3D,
    vVTDist,
    steps,
    metrics,
  };
}

export function solveConcept3(p: Concept3Params): TrapezoidSolution {
  const dx = Math.max(30, p.a0b0);
  const hA = Math.max(0, p.hA);
  const hB = Math.max(0, p.hB);
  const dA = Math.max(0, p.dA);
  const dB = Math.max(0, p.dB);

  const dy = hB - hA;
  const dz = dB - dA;

  const fvLen = Math.hypot(dx, dy);
  const tvLen = Math.hypot(dx, dz);
  const TL = Math.sqrt(dx * dx + dy * dy + dz * dz);

  const x0 = -dx / 2 + 12;
  const A3D: Vec3 = { x: x0, y: hA, z: dA };
  const B3D: Vec3 = { x: x0 + dx, y: hB, z: dB };

  const aPrime: Vec2 = { x: x0, y: hA };
  const bPrime: Vec2 = { x: x0 + dx, y: hB };
  const a: Vec2 = { x: x0, y: -dA };
  const b: Vec2 = { x: x0 + dx, y: -dB };

  // TV Trapezoid (HP data): perpendicular to ab going downward (away from XY)
  const nTV: Vec2 = { x: -dz / tvLen, y: -dx / tvLen };
  const A1: Vec2 = { x: a.x + hA * nTV.x, y: a.y + hA * nTV.y };
  const B1: Vec2 = { x: b.x + hB * nTV.x, y: b.y + hB * nTV.y };

  // FV Trapezoid (VP data): perpendicular to a'b' going upward (away from XY)
  const nFV: Vec2 = { x: -dy / fvLen, y: dx / fvLen };
  const A2: Vec2 = { x: aPrime.x + dA * nFV.x, y: aPrime.y + dA * nFV.y };
  const B2: Vec2 = { x: bPrime.x + dB * nFV.x, y: bPrime.y + dB * nFV.y };

  const theta = Math.atan2(Math.abs(dy), tvLen) * RAD2DEG;
  const phi = Math.atan2(Math.abs(dz), fvLen) * RAD2DEG;
  const alpha = Math.atan2(Math.abs(dy), dx) * RAD2DEG;
  const beta = Math.atan2(Math.abs(dz), dx) * RAD2DEG;

  let hPrimeX: number | null = null;
  let ht: Vec2 | null = null;
  let ht3D: Vec3 | null = null;
  let hPrimeHTDist: number | null = null;
  if (Math.abs(dy) > 1e-3) {
    const tH = -hA / dy;
    hPrimeX = x0 + tH * dx;
    const zH = dA + tH * dz;
    ht = { x: hPrimeX, y: -zH };
    ht3D = { x: hPrimeX, y: 0, z: zH };
    hPrimeHTDist = Math.abs(zH);
  }

  let vX: number | null = null;
  let vt: Vec2 | null = null;
  let vt3D: Vec3 | null = null;
  let vVTDist: number | null = null;
  if (Math.abs(dz) > 1e-3) {
    const tV = -dA / dz;
    vX = x0 + tV * dx;
    const yV = hA + tV * dy;
    vt = { x: vX, y: yV };
    vt3D = { x: vX, y: yV, z: 0 };
    vVTDist = Math.abs(yV);
  }

  const aOnVP = dA < 0.05;
  const bOnVP = dB < 0.05;

  const vpCaseNote = aOnVP
    ? "A is on VP → a lies on xy, so there is NO a₀a and NO a'A₂ (A₂ = a' = VT)."
    : bOnVP
    ? "B is on VP → b lies on xy, so there is NO b₀b and NO b'B₂ (B₂ = b' = VT)."
    : `a'A₂ = ${round1(dA)} mm and b'B₂ = ${round1(dB)} mm perpendicular to a'b'.`;

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Possible Data on HP — A₁B₁, HT & θ',
      description: `A₁B₁ (TL = ${round1(TL)} mm) is the true length constructed on HP perpendicular to ab (aA₁ = ${round1(hA)} mm, bB₁ = ${round1(hB)} mm). HT is the point of intersection of A₁B₁ and ab. θ = ${round1(theta)}° is the angle between ab and A₁B₁.`,
      formula: 'HT = A₁B₁ ∩ ab, θ = ∠ (ab, A₁B₁)',
    },
    {
      stepNumber: 2,
      title: 'Possible Data on VP — A₂B₂, VT & φ',
      description: `A₂B₂ (TL = ${round1(TL)} mm) is the true length constructed on VP perpendicular to a'b'. VT is the point of intersection of A₂B₂ and a'b'. φ = ${round1(phi)}° is the angle between A₂B₂ and a'b'.`,
      formula: "VT = A₂B₂ ∩ a'b', φ = ∠ (A₂B₂, a'b')",
    },
    {
      stepNumber: 3,
      title: 'Special Case: If End A is on VP (dA = 0)',
      description:
        "When A lies on VP, top view point a falls directly on the xy line. Therefore projector segment a₀a disappears (length = 0) and trapezoid perpendicular a'A₂ disappears (A₂ = a' = VT).",
      formula: "dA = 0 → no a₀a, no a'A₂",
    },
    {
      stepNumber: 4,
      title: 'Special Case: If End B is on VP (dB = 0)',
      description:
        "When B lies on VP, top view point b falls directly on the xy line. Therefore projector segment b₀b disappears (length = 0) and trapezoid perpendicular b'B₂ disappears (B₂ = b' = VT).",
      formula: "dB = 0 → no b₀b, no b'B₂",
    },
    {
      stepNumber: 5,
      title: 'Current Configuration Summary',
      description: vpCaseNote,
      formula: `TL = ${round1(TL)} mm, θ = ${round1(theta)}°, φ = ${round1(phi)}°`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'TL (A₁B₁ = A₂B₂)', value: `${round1(TL)} mm` },
    { label: "FVL (a'b') / TVL (ab)", value: `${round1(fvLen)} / ${round1(tvLen)} mm` },
    { label: 'θ (ab ↔ A₁B₁)', value: `${round1(theta)}°` },
    { label: "φ (A₂B₂ ↔ a'b')", value: `${round1(phi)}°` },
    { label: 'End A on VP?', value: aOnVP ? "Yes (no a₀a, no a'A₂)" : `No (dA = ${round1(dA)} mm)` },
    { label: 'End B on VP?', value: bOnVP ? "Yes (no b₀b, no b'B₂)" : `No (dB = ${round1(dB)} mm)` },
  ];

  return {
    A3D,
    B3D,
    aPrime,
    bPrime,
    a,
    b,
    A1,
    B1,
    A2,
    B2,
    a0X: x0,
    b0X: x0 + dx,
    a0b0: dx,
    hA,
    hB,
    dA,
    dB,
    tvLength: tvLen,
    fvLength: fvLen,
    trueLength: TL,
    theta,
    phi,
    alpha,
    beta,
    hPrimeX,
    ht,
    ht3D,
    hPrimeHTDist,
    vX,
    vt,
    vt3D,
    vVTDist,
    steps,
    metrics,
  };
}

export interface Module2AxisRuleSolution {
  vertices: Vec3[];
  edges: [number, number][];
  faces: number[][];
  axisStart: Vec3;
  axisEnd: Vec3;
  axisPerpTo: 'HP' | 'VP';
  startView: 'tv' | 'fv';
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule2AxisRules(p: Module2AxisRuleParams): Module2AxisRuleSolution {
  const isCylOrCone = p.solid === 'cylinder' || p.solid === 'cone';
  const isPyramid = p.solid === 'pentagonal_pyramid' || p.solid === 'cone';
  const sides =
    p.solid === 'square_prism'
      ? 4
      : p.solid === 'pentagonal_pyramid'
      ? 5
      : p.solid === 'hexagonal_prism'
      ? 6
      : 20;

  const R = isCylOrCone ? p.baseSide / 2 : p.baseSide / (2 * Math.sin(Math.PI / sides));
  const rotOffset = p.solid === 'square_prism' ? Math.PI / 4 : -Math.PI / 2;

  const base2D: Vec2[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotOffset + (i * 2 * Math.PI) / sides;
    base2D.push({ x: R * Math.cos(a), y: R * Math.sin(a) });
  }

  const gap = Math.max(8, p.clearance);
  const h = Math.max(25, p.axisHeight);

  // Build vertices in either HP-perpendicular (vertical Y axis) or VP-perpendicular (Z axis) orientation
  const vertices: Vec3[] = [];
  const edges: [number, number][] = [];
  const faces: number[][] = [];

  const placeBasePt = (pt: Vec2, along: number): Vec3 => {
    if (p.axisPerpTo === 'HP') {
      // Base rests on HP (y = 0), axis goes vertically up (+Y), clearance in front of VP (+Z)
      return { x: pt.x, y: along, z: R + gap + pt.y };
    }
    // Base rests on VP (z = 0), axis goes horizontally out (+Z), clearance above HP (+Y)
    return { x: pt.x, y: R + gap - pt.y, z: along };
  };

  if (isPyramid) {
    base2D.forEach((pt) => vertices.push(placeBasePt(pt, 0)));
    const apexIdx = sides;
    vertices.push(placeBasePt({ x: 0, y: 0 }, h));
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      edges.push([i, next]);
      edges.push([i, apexIdx]);
      faces.push([i, next, apexIdx]);
    }
    faces.push([...Array(sides).keys()].reverse());
  } else {
    base2D.forEach((pt) => vertices.push(placeBasePt(pt, 0)));
    base2D.forEach((pt) => vertices.push(placeBasePt(pt, h)));
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      edges.push([i, next]);
      edges.push([i + sides, next + sides]);
      edges.push([i, i + sides]);
      faces.push([i, next, next + sides, i + sides]);
    }
    faces.push([...Array(sides).keys()].reverse());
    faces.push([...Array(sides).keys()].map((i) => i + sides));
  }

  const axisStart = placeBasePt({ x: 0, y: 0 }, 0);
  const axisEnd = placeBasePt({ x: 0, y: 0 }, h);

  const isHP = p.axisPerpTo === 'HP';
  const startView: 'tv' | 'fv' = isHP ? 'tv' : 'fv';

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Rule 1 — Identify the Plane Perpendicular to the Axis',
      description:
        `Always start the drawing with the view of the reference plane to which the solid's axis is perpendicular. Here, the axis is perpendicular to ${p.axisPerpTo}.`,
      formula: isHP ? 'Axis ⊥ HP → True Shape on HP' : 'Axis ⊥ VP → True Shape on VP',
    },
    {
      stepNumber: 2,
      title: isHP
        ? 'Rule 2 — Start with Top View (on HP)'
        : 'Rule 3 — Start with Front View (on VP)',
      description: isHP
        ? `Because the axis is ⊥ HP, draw the Top View FIRST below XY showing the true shape of the base (clearance = ${round1(gap)} mm in front of VP).`
        : `Because the axis is ⊥ VP, draw the Front View FIRST above XY showing the true shape of the base (clearance = ${round1(gap)} mm above HP).`,
      formula: isHP ? 'STEP 1 = Top View (TV)' : 'STEP 1 = Front View (FV)',
    },
    {
      stepNumber: 3,
      title: isHP
        ? 'Project Up to Obtain Front View (on VP)'
        : 'Project Down to Obtain Top View (on HP)',
      description: isHP
        ? `Draw vertical projectors upward from every base corner to XY. Measure the axis length (${round1(h)} mm) perpendicular to XY to complete the Front View.`
        : `Draw vertical projectors downward from every base corner to XY. Measure the axis length (${round1(h)} mm) perpendicular to XY to complete the Top View.`,
      formula: `Axis length = ${round1(h)} mm (⊥ XY)`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Axis Perpendicular To', value: isHP ? 'HP (Vertical Solid)' : 'VP (Horizontal Solid)' },
    { label: 'Start Drawing With', value: isHP ? 'Top View (TV)' : 'Front View (FV)' },
    { label: 'True Shape Appears In', value: isHP ? 'Top View (below XY)' : 'Front View (above XY)' },
    { label: 'Base Size / Dia', value: `${round1(p.baseSide)} mm` },
    { label: 'Axis Length', value: `${round1(h)} mm` },
    { label: isHP ? 'Nearest edge to VP' : 'Nearest edge to HP', value: `${round1(gap)} mm` },
  ];

  return {
    vertices,
    edges,
    faces,
    axisStart,
    axisEnd,
    axisPerpTo: p.axisPerpTo,
    startView,
    steps,
    metrics,
  };
}

export interface SolidStageData {
  vertices: Vec3[]; // [a, b, c, d, o]
  baseCenter: Vec3; // o1
  fvVisible: boolean[]; // parallel to edges
  tvVisible: boolean[]; // parallel to edges
}

export interface Module2QA1Solution {
  labels: string[]; // ['a', 'b', 'c', 'd', 'o']
  edges: [number, number][];
  faces: number[][]; // outward CCW winding
  stage1: SolidStageData;
  stage2: SolidStageData;
  stage3: SolidStageData;
  thetaBase: number;
  betaAxis: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function computeConvexEdgeVisibility(
  verts: Vec3[],
  faces: number[][],
  edges: [number, number][],
  viewDir: Vec3
): boolean[] {
  // Ensure each face normal points outward (away from centroid)
  const centroid: Vec3 = { x: 0, y: 0, z: 0 };
  verts.forEach((v) => {
    centroid.x += v.x;
    centroid.y += v.y;
    centroid.z += v.z;
  });
  centroid.x /= verts.length;
  centroid.y /= verts.length;
  centroid.z /= verts.length;

  const faceFrontFacing = faces.map((f) => {
    const p0 = verts[f[0]];
    const p1 = verts[f[1]];
    const p2 = verts[f[2]];
    const e1 = { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z };
    const e2 = { x: p2.x - p0.x, y: p2.y - p0.y, z: p2.z - p0.z };
    let nx = e1.y * e2.z - e1.z * e2.y;
    let ny = e1.z * e2.x - e1.x * e2.z;
    let nz = e1.x * e2.y - e1.y * e2.x;
    // Flip if pointing inward toward centroid
    const fc = {
      x: f.reduce((s, idx) => s + verts[idx].x, 0) / f.length - centroid.x,
      y: f.reduce((s, idx) => s + verts[idx].y, 0) / f.length - centroid.y,
      z: f.reduce((s, idx) => s + verts[idx].z, 0) / f.length - centroid.z,
    };
    if (nx * fc.x + ny * fc.y + nz * fc.z < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    return nx * viewDir.x + ny * viewDir.y + nz * viewDir.z > 1e-4;
  });

  return edges.map(([u, v]) => {
    let anyFront = false;
    faces.forEach((f, fi) => {
      if (f.includes(u) && f.includes(v) && faceFrontFacing[fi]) {
        anyFront = true;
      }
    });
    return anyFront;
  });
}

export function solveModule2QA1(p: Module2QA1Params): Module2QA1Solution {
  const s = Math.max(20, p.baseEdge);
  const h = Math.max(30, p.axisHeight);
  const thetaAxis = Math.max(10, Math.min(80, p.thetaAxis));
  const thetaBase = 90 - thetaAxis; // base inclination to HP
  const phiEdge = Math.max(5, Math.min(85, p.phiEdge));

  const tBaseRad = thetaBase * DEG2RAD;
  const phiRad = phiEdge * DEG2RAD;

  // Vertex indices: 0=a, 1=b, 2=c, 3=d, 4=o
  const labels = ['a', 'b', 'c', 'd', 'o'];
  const edges: [number, number][] = [
    [0, 1], // ab (resting edge on HP)
    [1, 2], // bc
    [2, 3], // cd
    [3, 0], // da
    [0, 4], // oa
    [1, 4], // ob
    [2, 4], // oc
    [3, 4], // od
  ];
  const faces: number[][] = [
    [0, 1, 2, 3], // base abcd
    [0, 1, 4], // oab
    [1, 2, 4], // obc
    [2, 3, 4], // ocd
    [3, 0, 4], // oda
  ];

  const zStart = 18;
  // STAGE 1: Axis ⊥ HP, resting edge ab on right side (x = 0) perpendicular to XY
  const s1Verts: Vec3[] = [
    { x: 0, y: 0, z: zStart }, // a (right, nearer VP)
    { x: 0, y: 0, z: zStart + s }, // b (right, farther from VP)
    { x: -s, y: 0, z: zStart + s }, // c (left, farther from VP)
    { x: -s, y: 0, z: zStart }, // d (left, nearer VP)
    { x: -s / 2, y: h, z: zStart + s / 2 }, // o (apex)
  ];
  const s1Center: Vec3 = { x: -s / 2, y: 0, z: zStart + s / 2 };

  // STAGE 2: Tilt about resting edge ab (x=0, y=0) by thetaBase (base goes up-left, axis leans RIGHT at thetaAxis to HP)
  const rotZ = (v: Vec3): Vec3 => {
    // Rotate point around Z-axis passing through (0,0) CCW in screen?
    // Base points have x < 0, y = 0 -> need x' = x*cos(tB), y' = -x*sin(tB) (positive!)
    // Apex has x < 0, y > 0 -> x' = x*cos(tB) + y*sin(tB), y' = -x*sin(tB) + y*cos(tB)
    return {
      x: v.x * Math.cos(tBaseRad) + v.y * Math.sin(tBaseRad),
      y: -v.x * Math.sin(tBaseRad) + v.y * Math.cos(tBaseRad),
      z: v.z,
    };
  };
  const s2Verts = s1Verts.map(rotZ);
  const s2Center = rotZ(s1Center);

  // STAGE 3: Rotate Stage 2 on HP so edge ab makes phiEdge (60°) to XY,
  // with apex o AWAY from VP (+Z, nearer to observer) and on the RIGHT (+X) side.
  // Direction b->a = (+cos(phi), 0, -sin(phi)), outward right+away normal n = (+sin(phi), 0, +cos(phi))
  const eBA: Vec2 = { x: Math.cos(phiRad), y: -Math.sin(phiRad) };
  const nOut: Vec2 = { x: Math.sin(phiRad), y: Math.cos(phiRad) };

  const placeStage3 = (v: Vec3): Vec3 => {
    // In stage 2: a is at (0,0,zStart), b is at (0,0,zStart+s)
    // along = distance from b toward a along edge ba; perp = v.x (+X side toward apex o)
    const along = zStart + s - v.z;
    const perp = v.x;
    return {
      x: along * eBA.x + perp * nOut.x,
      y: v.y,
      z: along * eBA.y + perp * nOut.y,
    };
  };
  const rawS3Verts = s2Verts.map(placeStage3);
  const rawS3Center = placeStage3(s2Center);
  // Shift Z so entire Stage 3 Top View sits cleanly in front of VP (below XY, minZ = 14)
  const minZ3 = Math.min(...rawS3Verts.map((v) => v.z));
  const zShift = 14 - minZ3;
  const s3Verts = rawS3Verts.map((v) => ({ x: v.x, y: v.y, z: v.z + zShift }));
  const s3Center: Vec3 = {
    x: rawS3Center.x,
    y: rawS3Center.y,
    z: rawS3Center.z + zShift,
  };

  // Center X of Stage 3 around 0 so the 3D viewport shows it cleanly centered
  const s3AvgX = (s3Verts[0].x + s3Verts[1].x + s3Verts[2].x + s3Verts[3].x + s3Verts[4].x) / 5;
  const s3VertsCentered = s3Verts.map((v) => ({ x: v.x - s3AvgX, y: v.y, z: v.z }));
  const s3CenterCentered = { x: s3Center.x - s3AvgX, y: s3Center.y, z: s3Center.z };

  // Compute exact apparent angle β of axis in TV to XY (for display)
  const axDx = s3VertsCentered[4].x - s3CenterCentered.x;
  const axDz = s3VertsCentered[4].z - s3CenterCentered.z;
  const betaAxis = Math.atan2(Math.abs(axDz), Math.abs(axDx)) * RAD2DEG;

  const fvDir: Vec3 = { x: 0, y: 0, z: 1 };
  const tvDir: Vec3 = { x: 0, y: 1, z: 0 };

  const stage1: SolidStageData = {
    vertices: s1Verts,
    baseCenter: s1Center,
    fvVisible: computeConvexEdgeVisibility(s1Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s1Verts, faces, edges, tvDir),
  };
  const stage2: SolidStageData = {
    vertices: s2Verts,
    baseCenter: s2Center,
    fvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, tvDir),
  };
  const stage3: SolidStageData = {
    vertices: s3VertsCentered,
    baseCenter: s3CenterCentered,
    fvVisible: computeConvexEdgeVisibility(s3VertsCentered, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s3VertsCentered, faces, edges, tvDir),
  };

  const apexH = s2Verts[4].y;
  const baseUpperH = s2Verts[2].y;
  const axisTVLen = Math.hypot(axDx, axDz);

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP)',
      description: `Start with Top View: square abcd (edge = ${round1(s)} mm) with resting edge ab perpendicular to XY on the right side. Project up to draw the triangular Front View of axis height ${round1(h)} mm.`,
      formula: `Base = ${round1(s)} mm, Axis = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Axis ${round1(thetaAxis)}° to HP (Base = ${round1(thetaBase)}° to HP)`,
      description: `Reproduce the FV triangle tilted about edge a'(b') on XY so the base makes θ_base = 90° − ${round1(thetaAxis)}° = ${round1(thetaBase)}° with XY (axis leans right at ${round1(thetaAxis)}°). Project down with horizontal loci to obtain Stage 2 TV; resting edge ab is hidden (dashed).`,
      formula: `θ_axis = ${round1(thetaAxis)}°, θ_base = ${round1(thetaBase)}°, o' height = ${round1(apexH)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Tilt Edge ab at φ = ${round1(phiEdge)}° to VP (Apex Away & Right)`,
      description: `Reproduce Stage 2 TV rigidly so resting edge ab makes φ = ${round1(phiEdge)}° with XY and apex o points away from VP (nearer to observer) on the right side. Project vertically upward to meet horizontal height loci from Stage 2 FV to complete the final Front View.`,
      formula: `φ (ab to XY) = ${round1(phiEdge)}°, Axis TVL = ${round1(axisTVLen)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Edge / Axis', value: `${round1(s)} mm / ${round1(h)} mm` },
    { label: 'θ (axis) / θ (base)', value: `${round1(thetaAxis)}° / ${round1(thetaBase)}°` },
    { label: 'φ (edge ab to VP)', value: `${round1(phiEdge)}°` },
    { label: 'Apex o\' Height above HP', value: `${round1(apexH)} mm` },
    { label: 'Upper Edge c\'d\' Height', value: `${round1(baseUpperH)} mm` },
    { label: 'Axis TVL / β', value: `${round1(axisTVLen)} mm / ${round1(betaAxis)}°` },
  ];

  return {
    labels,
    edges,
    faces,
    stage1,
    stage2,
    stage3,
    thetaBase,
    betaAxis,
    steps,
    metrics,
  };
}

export interface Module2QA2Solution {
  labels: string[]; // ['a', 'b', 'c', 'd', 'e', 'o']
  edges: [number, number][];
  faces: number[][];
  stage1: SolidStageData;
  stage2: SolidStageData;
  stage3: SolidStageData;
  slantTL: number;
  slantTVL: number;
  betaSlant: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule2QA2(p: Module2QA2Params): Module2QA2Solution {
  const s = Math.max(12, p.baseEdge);
  const h = Math.max(30, p.axisHeight);
  const thetaSlant = Math.max(15, Math.min(72, p.thetaSlant));
  const maxPhi = Math.max(5, 89 - thetaSlant);
  const phiSlant = Math.max(5, Math.min(maxPhi, p.phiSlant));

  const R = s / (2 * Math.sin(Math.PI / 5)); // circumradius
  const slantTL = Math.hypot(R, h); // true length of slant edge oa
  const thetaRad = thetaSlant * DEG2RAD;
  const phiRad = phiSlant * DEG2RAD;

  // Stage 2 TVL of slant edge oa
  const slantTVL = slantTL * Math.cos(thetaRad);
  // Apparent angle β of slant edge oa in Stage 3 TV
  const sinBeta = Math.min(0.9999, (slantTL * Math.sin(phiRad)) / Math.max(1e-4, slantTVL));
  const betaRad = Math.asin(sinBeta);
  const betaSlant = betaRad * RAD2DEG;

  // Vertex indices: 0=a (resting corner on HP), 1=b, 2=c, 3=d, 4=e, 5=o (apex)
  const labels = ['a', 'b', 'c', 'd', 'e', 'o'];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    [0, 5],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
  ];
  const faces: number[][] = [
    [0, 1, 2, 3, 4], // base abcde
    [0, 1, 5],
    [1, 2, 5],
    [2, 3, 5],
    [3, 4, 5],
    [4, 0, 5],
  ];

  const zCenter = 32;
  // STAGE 1: Axis ⊥ HP, corner a at rightmost (+R, 0, zCenter), opposite edge cd vertical on left
  const s1Verts: Vec3[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i * 2 * Math.PI) / 5; // i=0 -> a (+R, 0); i=2,3 -> c, d on left (-R cos36, ±R sin36)
    s1Verts.push({
      x: R * Math.cos(ang),
      y: 0,
      z: zCenter + R * Math.sin(ang),
    });
  }
  s1Verts.push({ x: 0, y: h, z: zCenter }); // o (apex)
  const s1Center: Vec3 = { x: 0, y: 0, z: zCenter };

  // Shift Stage 1 so corner a sits at x = 0 (pivot point)
  const shiftS1 = (v: Vec3): Vec3 => ({ x: v.x - R, y: v.y, z: v.z });
  const s1VertsPivot = s1Verts.map(shiftS1);
  const s1CenterPivot = shiftS1(s1Center);

  // STAGE 2: Rotate CW around corner a (0,0) so slant edge a->o makes +thetaSlant above +X axis (leaning up-right)
  const curAOAngle = Math.atan2(s1VertsPivot[5].y - s1VertsPivot[0].y, s1VertsPivot[5].x - s1VertsPivot[0].x);
  const rotAngle = thetaRad - curAOAngle; // negative (CW)
  const cosR = Math.cos(rotAngle);
  const sinR = Math.sin(rotAngle);
  const rotS2 = (v: Vec3): Vec3 => ({
    x: v.x * cosR - v.y * sinR,
    y: v.x * sinR + v.y * cosR,
    z: v.z,
  });
  const s2Verts = s1VertsPivot.map(rotS2);
  const s2Center = rotS2(s1CenterPivot);

  // STAGE 3: Rotate Stage 2 rigidly on HP so slant edge a->o makes apparent angle β with XY,
  // pointing up-right (+cos β, -sin β) in (x, z) so o is closer to VP & on the right (matching sketch).
  const axS2 = s2Verts[5].x - s2Verts[0].x;
  const azS2 = s2Verts[5].z - s2Verts[0].z;
  const lenS2 = Math.hypot(axS2, azS2) || 1;
  const uAO: Vec2 = { x: axS2 / lenS2, y: azS2 / lenS2 };
  const tAO: Vec2 = { x: Math.cos(betaRad), y: -Math.sin(betaRad) }; // target direction in (x, z)
  // 2D rotation from uAO to tAO
  const cos3 = uAO.x * tAO.x + uAO.y * tAO.y;
  const sin3 = uAO.x * tAO.y - uAO.y * tAO.x;
  const rotS3 = (v: Vec3): Vec3 => {
    const dx = v.x - s2Verts[0].x;
    const dz = v.z - s2Verts[0].z;
    return {
      x: dx * cos3 - dz * sin3,
      y: v.y,
      z: dx * sin3 + dz * cos3,
    };
  };
  const rawS3 = s2Verts.map(rotS3);
  const rawS3C = rotS3(s2Center);
  const minZ3 = Math.min(...rawS3.map((v) => v.z));
  const zShift3 = 14 - minZ3;
  const avgX3 = rawS3.reduce((acc, v) => acc + v.x, 0) / rawS3.length;
  const s3Verts = rawS3.map((v) => ({ x: v.x - avgX3, y: v.y, z: v.z + zShift3 }));
  const s3Center: Vec3 = { x: rawS3C.x - avgX3, y: rawS3C.y, z: rawS3C.z + zShift3 };

  const fvDir: Vec3 = { x: 0, y: 0, z: 1 };
  const tvDir: Vec3 = { x: 0, y: 1, z: 0 };

  const stage1: SolidStageData = {
    vertices: s1VertsPivot,
    baseCenter: s1CenterPivot,
    fvVisible: computeConvexEdgeVisibility(s1VertsPivot, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s1VertsPivot, faces, edges, tvDir),
  };
  const stage2: SolidStageData = {
    vertices: s2Verts,
    baseCenter: s2Center,
    fvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, tvDir),
  };
  const stage3: SolidStageData = {
    vertices: s3Verts,
    baseCenter: s3Center,
    fvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, tvDir),
  };

  const apexH = s2Verts[5].y;
  const baseMaxH = Math.max(s2Verts[2].y, s2Verts[3].y);

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP, Corner a on Right)',
      description: `Start with Top View: regular pentagon abcde (edge = ${round1(s)} mm, R = ${round1(R)} mm) with corner a on the right and opposite edge cd perpendicular to XY. Project up to draw the Front View (height = ${round1(h)} mm); true length of slant edge oa = ${round1(slantTL)} mm.`,
      formula: `R = ${round1(R)} mm, TL(oa) = ${round1(slantTL)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Slant Edge o'a' to θ = ${round1(thetaSlant)}° to HP`,
      description: `Keep corner a' on XY and rotate the FV rigidly so slant edge a'o' makes ${round1(thetaSlant)}° above XY (leaning right). Project down with horizontal loci from Stage 1 TV to draw Stage 2 TV; apparent length oa = ${round1(slantTVL)} mm.`,
      formula: `θ(oa) = ${round1(thetaSlant)}°, oa TVL = ${round1(slantTVL)} mm, o' height = ${round1(apexH)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Find Apparent Angle β = ${round1(betaSlant)}° from True φ = ${round1(phiSlant)}°`,
      description: `Since φ = ${round1(phiSlant)}° is the TRUE inclination of slant edge oa to VP, lay off TL = ${round1(slantTL)} mm at ${round1(phiSlant)}° to mark the locus of a₂. Cut this locus with an arc of Stage 2 TVL (${round1(slantTVL)} mm) to get β = ${round1(betaSlant)}°.`,
      formula: `β = sin⁻¹(sin ${round1(phiSlant)}° / cos ${round1(thetaSlant)}°) = ${round1(betaSlant)}°`,
    },
    {
      stepNumber: 4,
      title: 'Complete Stage 3 Top View & Final Front View',
      description: `Reproduce Stage 2 TV with slant edge oa aligned along the β = ${round1(betaSlant)}° line. Project every corner vertically upward to meet the horizontal height loci from Stage 2 FV.`,
      formula: `Corner a' on XY, o' height = ${round1(apexH)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Edge / Height', value: `${round1(s)} mm / ${round1(h)} mm` },
    { label: 'Slant Edge TL (oa)', value: `${round1(slantTL)} mm` },
    { label: 'Stage 2 TVL (oa)', value: `${round1(slantTVL)} mm` },
    { label: 'θ / φ (True)', value: `${round1(thetaSlant)}° / ${round1(phiSlant)}°` },
    { label: 'β (Apparent in TV)', value: `${round1(betaSlant)}°` },
    { label: 'Apex o\' / Edge c\'d\' H', value: `${round1(apexH)} / ${round1(baseMaxH)} mm` },
  ];

  return {
    labels,
    edges,
    faces,
    stage1,
    stage2,
    stage3,
    slantTL,
    slantTVL,
    betaSlant,
    steps,
    metrics,
  };
}

export interface ConeStageData {
  basePoints: Vec3[]; // 8 equally spaced base points a..h
  apex: Vec3; // o
  baseCenter: Vec3; // o1
  ringPoints: Vec3[]; // 36 smooth base ring points for ellipses & 3D cone
  ringFvVisible: boolean[]; // per segment i -> (i+1)%36
  ringTvVisible: boolean[]; // per segment i -> (i+1)%36
  genFvVisible: boolean[]; // per generator i=0..7
  genTvVisible: boolean[]; // per generator i=0..7
  fvTangents: [number, number] | null; // indices into ringPoints for outer tangent contour
  tvTangents: [number, number] | null;
  fvBaseFacesObserver: boolean;
  tvBaseFacesObserver: boolean;
}

export interface Module2QA3Solution {
  labels: string[]; // ['a','b','c','d','e','f','g','h']
  stage1: ConeStageData;
  stage2: ConeStageData;
  stage3: ConeStageData;
  generatorLength: number; // L = sqrt(R^2 + h^2)
  halfConeAngle: number; // α = atan(R / h) deg (also axis angle to HP in Stage 2/3)
  baseCenterHeight: number; // o1' height above HP in Stage 2/3
  topPointHeight: number; // e' height above HP in Stage 2/3
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function computeTangentPair(
  apex: Vec3,
  center: Vec3,
  ring: Vec3[],
  view: 'fv' | 'tv'
): [number, number] | null {
  const proj = (v: Vec3): Vec2 => (view === 'fv' ? { x: v.x, y: v.y } : { x: v.x, y: v.z });
  const o = proj(apex);
  const c = proj(center);
  const refX = c.x - o.x;
  const refY = c.y - o.y;
  const refLen = Math.hypot(refX, refY);
  if (refLen < 1e-3) return null;
  const refAng = Math.atan2(refY, refX);

  let minAng = Infinity;
  let maxAng = -Infinity;
  let minIdx = 0;
  let maxIdx = 0;
  let allSameSide = true;

  for (let i = 0; i < ring.length; i++) {
    const p = proj(ring[i]);
    const dx = p.x - o.x;
    const dy = p.y - o.y;
    if (Math.hypot(dx, dy) < 1e-3) return null;
    let rel = Math.atan2(dy, dx) - refAng;
    while (rel > Math.PI) rel -= 2 * Math.PI;
    while (rel < -Math.PI) rel += 2 * Math.PI;
    if (Math.abs(rel) > Math.PI * 0.495) {
      allSameSide = false;
    }
    if (rel < minAng) {
      minAng = rel;
      minIdx = i;
    }
    if (rel > maxAng) {
      maxAng = rel;
      maxIdx = i;
    }
  }
  if (!allSameSide || maxAng - minAng < 1e-3) return null;
  return [minIdx, maxIdx];
}

function buildConeStage(
  basePoints: Vec3[],
  ringPoints: Vec3[],
  apex: Vec3,
  baseCenter: Vec3,
  R: number,
  h: number
): ConeStageData {
  const L = Math.hypot(R, h);
  const axX = apex.x - baseCenter.x;
  const axY = apex.y - baseCenter.y;
  const axZ = apex.z - baseCenter.z;
  const axLen = Math.hypot(axX, axY, axZ) || 1;
  const axisDir: Vec3 = { x: axX / axLen, y: axY / axLen, z: axZ / axLen };
  // Outward base normal points opposite to axisDir (away from apex)
  const baseNormal: Vec3 = { x: -axisDir.x, y: -axisDir.y, z: -axisDir.z };

  // Observer directions: FV (+z toward observer in front of VP), TV (+y above HP)
  const fvDotBase = baseNormal.z;
  const tvDotBase = baseNormal.y;
  const fvBaseFacesObserver = fvDotBase >= -1e-4;
  const tvBaseFacesObserver = tvDotBase >= -1e-4;

  const latNormal = (pt: Vec3): Vec3 => {
    const rx = (pt.x - baseCenter.x) / (R || 1);
    const ry = (pt.y - baseCenter.y) / (R || 1);
    const rz = (pt.z - baseCenter.z) / (R || 1);
    return {
      x: (h / L) * rx + (R / L) * axisDir.x,
      y: (h / L) * ry + (R / L) * axisDir.y,
      z: (h / L) * rz + (R / L) * axisDir.z,
    };
  };

  const nRing = ringPoints.length;
  const ringFvVisible: boolean[] = [];
  const ringTvVisible: boolean[] = [];
  for (let i = 0; i < nRing; i++) {
    const p1 = ringPoints[i];
    const p2 = ringPoints[(i + 1) % nRing];
    const mid: Vec3 = {
      x: (p1.x + p2.x) * 0.5,
      y: (p1.y + p2.y) * 0.5,
      z: (p1.z + p2.z) * 0.5,
    };
    const nm = latNormal(mid);
    ringFvVisible.push(fvBaseFacesObserver || nm.z >= -1e-4);
    ringTvVisible.push(tvBaseFacesObserver || nm.y >= -1e-4);
  }

  const genFvVisible = basePoints.map((pt) => latNormal(pt).z >= -1e-4);
  const genTvVisible = basePoints.map((pt) => latNormal(pt).y >= -1e-4);

  return {
    basePoints,
    apex,
    baseCenter,
    ringPoints,
    ringFvVisible,
    ringTvVisible,
    genFvVisible,
    genTvVisible,
    fvTangents: computeTangentPair(apex, baseCenter, ringPoints, 'fv'),
    tvTangents: computeTangentPair(apex, baseCenter, ringPoints, 'tv'),
    fvBaseFacesObserver,
    tvBaseFacesObserver,
  };
}

export function solveModule2QA3(p: Module2QA3Params): Module2QA3Solution {
  const D = Math.max(24, p.diameter);
  const R = D / 2;
  const h = Math.max(30, p.axisHeight);
  const phiGen = Math.max(10, Math.min(80, p.phiGenerator));
  const L = Math.hypot(R, h);
  const alphaRad = Math.atan2(R, h); // half-cone angle = axis inclination to HP in Stage 2/3
  const halfConeAngle = alphaRad * RAD2DEG;
  const labels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  const zCenter = 34;
  const makeBasePt = (ang: number): Vec3 => ({
    x: R * Math.cos(ang),
    y: 0,
    z: zCenter - R * Math.sin(ang), // ang=0 -> a (+R, 0), ang=90° -> c (top, closer to XY), ang=180° -> e (-R, 0), ang=270° -> g (bottom)
  });

  // STAGE 1: Axis ⊥ HP, base on HP, pivot point a on right (+R, 0)
  const s1BaseRaw: Vec3[] = [];
  for (let i = 0; i < 8; i++) {
    s1BaseRaw.push(makeBasePt((i * Math.PI) / 4));
  }
  const ringCount = 36;
  const s1RingRaw: Vec3[] = [];
  for (let i = 0; i < ringCount; i++) {
    s1RingRaw.push(makeBasePt((i * 2 * Math.PI) / ringCount));
  }
  const s1ApexRaw: Vec3 = { x: 0, y: h, z: zCenter };
  const s1CenterRaw: Vec3 = { x: 0, y: 0, z: zCenter };

  // Shift Stage 1 so point a lies at x = 0 (pivot)
  const shiftS1 = (v: Vec3): Vec3 => ({ x: v.x - R, y: v.y, z: v.z });
  const s1Base = s1BaseRaw.map(shiftS1);
  const s1Ring = s1RingRaw.map(shiftS1);
  const s1Apex = shiftS1(s1ApexRaw);
  const s1Center = shiftS1(s1CenterRaw);

  // STAGE 2: Rotate CW around point a (0,0) so generator a->o lies flat on HP (+X axis: o at (L, 0))
  const curAngle = Math.atan2(s1Apex.y - s1Base[0].y, s1Apex.x - s1Base[0].x);
  const rot2 = -curAngle;
  const cos2 = Math.cos(rot2);
  const sin2 = Math.sin(rot2);
  const toS2 = (v: Vec3): Vec3 => ({
    x: v.x * cos2 - v.y * sin2,
    y: v.x * sin2 + v.y * cos2,
    z: v.z,
  });
  const s2Base = s1Base.map(toS2);
  const s2Ring = s1Ring.map(toS2);
  const s2Apex = toS2(s1Apex);
  const s2Center = toS2(s1Center);

  // STAGE 3: Rotate rigidly on HP around apex o so generator o->a points down-left at true φ to VP
  // (apex o stays near VP on the right, base faces towards the FV observer).
  const phiRad = phiGen * DEG2RAD;
  const cos3 = Math.cos(phiRad);
  const sin3 = -Math.sin(phiRad);
  const rot3Raw = (v: Vec3): Vec3 => {
    const dx = v.x - s2Apex.x;
    const dz = v.z - s2Apex.z;
    return {
      x: dx * cos3 - dz * sin3,
      y: v.y,
      z: dx * sin3 + dz * cos3,
    };
  };
  const r3Base = s2Base.map(rot3Raw);
  const r3Ring = s2Ring.map(rot3Raw);
  const r3Apex = rot3Raw(s2Apex);
  const r3Center = rot3Raw(s2Center);

  const allR3 = [...r3Ring, r3Apex];
  const minZ3 = Math.min(...allR3.map((v) => v.z));
  const zShift3 = Math.max(10 - minZ3, 12 - r3Apex.z);
  const minX3 = Math.min(...allR3.map((v) => v.x));
  const maxX3 = Math.max(...allR3.map((v) => v.x));
  const midX3 = (minX3 + maxX3) * 0.5;
  const shiftS3 = (v: Vec3): Vec3 => ({ x: v.x - midX3, y: v.y, z: v.z + zShift3 });

  const s3Base = r3Base.map(shiftS3);
  const s3Ring = r3Ring.map(shiftS3);
  const s3Apex = shiftS3(r3Apex);
  const s3Center = shiftS3(r3Center);

  const stage1 = buildConeStage(s1Base, s1Ring, s1Apex, s1Center, R, h);
  const stage2 = buildConeStage(s2Base, s2Ring, s2Apex, s2Center, R, h);
  const stage3 = buildConeStage(s3Base, s3Ring, s3Apex, s3Center, R, h);

  const baseCenterHeight = s2Center.y;
  const topPointHeight = s2Base[4].y; // e'

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP, 8 Equal Divisions)',
      description: `Draw the Top View circle of diameter Ø${round1(D)} mm (R = ${round1(R)} mm) and divide it into 8 equal parts a–h (a on right, e on left, c closest to XY). Project upward to draw the Front View triangle of axis height ${round1(h)} mm.`,
      formula: `Generator length L = √(${round1(R)}² + ${round1(h)}²) = ${round1(L)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Cone So Generator o'a' Lies ON HP`,
      description: `Keep point a' on XY and rotate the Front View clockwise until the extreme generator o'a' rests flat on XY (o' on right). The axis makes α = ${round1(halfConeAngle)}° to HP. Project down with horizontal loci from Stage 1 TV to plot the elliptical base in Stage 2 TV.`,
      formula: `α = tan⁻¹(${round1(R)}/${round1(h)}) = ${round1(halfConeAngle)}°, o₁' height = ${round1(baseCenterHeight)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Tilt Generator oa to φ = ${round1(phiGen)}° to VP (Apex Near VP)`,
      description: `Since generator oa lies completely in HP, it appears in true length (L = ${round1(L)} mm) in Top View — so φ = ${round1(phiGen)}° is laid off directly (no apparent angle β needed). Place apex o near XY on the right and reproduce Stage 2 TV sloping down-left.`,
      formula: `True φ = ${round1(phiGen)}° (oa lies in HP)`,
    },
    {
      stepNumber: 4,
      title: 'Project Final Front View (Base Faces Observer)',
      description: `Project all 8 base points (a–h), base center o₁, and apex o vertically up to intersect the horizontal height loci from Stage 2 FV. Join a'–h' with a smooth ellipse — since apex o is near VP, the entire circular base faces forward and is fully visible.`,
      formula: `e' height = ${round1(topPointHeight)} mm, a' and o' on XY`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Ø / Axis Height', value: `${round1(D)} mm / ${round1(h)} mm` },
    { label: 'Generator Length (L)', value: `${round1(L)} mm` },
    { label: 'Axis / Half-Cone α', value: `${round1(halfConeAngle)}°` },
    { label: 'Generator φ to VP', value: `${round1(phiGen)}° (True)` },
    { label: "Center o₁' / e' Height", value: `${round1(baseCenterHeight)} / ${round1(topPointHeight)} mm` },
    { label: 'Stage 3 Base Visibility', value: 'Fully Visible' },
  ];

  return {
    labels,
    stage1,
    stage2,
    stage3,
    generatorLength: L,
    halfConeAngle,
    baseCenterHeight,
    topPointHeight,
    steps,
    metrics,
  };
}

export interface Module2QA4Solution {
  labels: string[]; // ['a','b','c','d','e','o₁']
  edges: [number, number][];
  faces: number[][];
  stage1: SolidStageData;
  stage2: SolidStageData;
  stage3: SolidStageData;
  thetaBase: number; // 90 - thetaAxis
  axisTVL: number; // axisHeight * cos(thetaAxis)
  circumradius: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule2QA4(p: Module2QA4Params): Module2QA4Solution {
  const s = Math.max(15, p.baseEdge);
  const h = Math.max(30, p.axisHeight);
  const thetaAxis = Math.max(10, Math.min(75, p.thetaAxis));
  const thetaBase = 90 - thetaAxis;
  const betaAxis = Math.max(10, Math.min(80, p.betaAxis));

  const R = s / (2 * Math.sin(Math.PI / 5));
  const thetaRad = thetaAxis * DEG2RAD;
  const betaRad = betaAxis * DEG2RAD;
  const axisTVL = h * Math.cos(thetaRad);

  // Vertex indices: 0=a (resting corner on HP), 1=b, 2=c, 3=d, 4=e, 5=o1 (apex)
  const labels = ['a', 'b', 'c', 'd', 'e', 'o₁'];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    [0, 5],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
  ];
  const faces: number[][] = [
    [0, 1, 2, 3, 4],
    [0, 1, 5],
    [1, 2, 5],
    [2, 3, 5],
    [3, 4, 5],
    [4, 0, 5],
  ];

  const zCenter = 34;
  // STAGE 1: Axis ⊥ HP, corner a rightmost (+R, 0), opposite edge cd vertical on left
  const s1VertsRaw: Vec3[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i * 2 * Math.PI) / 5;
    s1VertsRaw.push({
      x: R * Math.cos(ang),
      y: 0,
      z: zCenter + R * Math.sin(ang),
    });
  }
  s1VertsRaw.push({ x: 0, y: h, z: zCenter }); // o1 apex
  const s1CenterRaw: Vec3 = { x: 0, y: 0, z: zCenter }; // o2 base center

  // Shift so resting corner a is at x = 0 (pivot)
  const shiftS1 = (v: Vec3): Vec3 => ({ x: v.x - R, y: v.y, z: v.z });
  const s1Verts = s1VertsRaw.map(shiftS1);
  const s1Center = shiftS1(s1CenterRaw);

  // STAGE 2: Rotate CW around corner a (0,0) so axis o2->o1 makes thetaAxis above +X (leaning up-right)
  const rot2 = -(90 - thetaAxis) * DEG2RAD;
  const cos2 = Math.cos(rot2);
  const sin2 = Math.sin(rot2);
  const toS2 = (v: Vec3): Vec3 => ({
    x: v.x * cos2 - v.y * sin2,
    y: v.x * sin2 + v.y * cos2,
    z: v.z,
  });
  const s2Verts = s1Verts.map(toS2);
  const s2Center = toS2(s1Center);

  // STAGE 3: Rotate rigidly on HP so TV of axis o2->o1 points up-right (+cos β, -sin β)
  // (apex o1 is towards VP and on the right side of the viewer; base pentagon is down-left).
  const axS2 = s2Verts[5].x - s2Center.x;
  const azS2 = s2Verts[5].z - s2Center.z;
  const lenS2 = Math.hypot(axS2, azS2) || 1;
  const uAx: Vec2 = { x: axS2 / lenS2, y: azS2 / lenS2 };
  const tAx: Vec2 = { x: Math.cos(betaRad), y: -Math.sin(betaRad) };
  const cos3 = uAx.x * tAx.x + uAx.y * tAx.y;
  const sin3 = uAx.x * tAx.y - uAx.y * tAx.x;

  const rot3Raw = (v: Vec3): Vec3 => {
    const dx = v.x - s2Center.x;
    const dz = v.z - s2Center.z;
    return {
      x: dx * cos3 - dz * sin3,
      y: v.y,
      z: dx * sin3 + dz * cos3,
    };
  };
  const r3Verts = s2Verts.map(rot3Raw);
  const r3Center = rot3Raw(s2Center);
  const minZ3 = Math.min(...r3Verts.map((v) => v.z));
  const zShift3 = Math.max(10 - minZ3, 12 - r3Verts[5].z);
  const minX3 = Math.min(...r3Verts.map((v) => v.x));
  const maxX3 = Math.max(...r3Verts.map((v) => v.x));
  const midX3 = (minX3 + maxX3) * 0.5;
  const shiftS3 = (v: Vec3): Vec3 => ({ x: v.x - midX3, y: v.y, z: v.z + zShift3 });

  const s3Verts = r3Verts.map(shiftS3);
  const s3Center = shiftS3(r3Center);

  const fvDir: Vec3 = { x: 0, y: 0, z: 1 };
  const tvDir: Vec3 = { x: 0, y: 1, z: 0 };

  const stage1: SolidStageData = {
    vertices: s1Verts,
    baseCenter: s1Center,
    fvVisible: computeConvexEdgeVisibility(s1Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s1Verts, faces, edges, tvDir),
  };
  const stage2: SolidStageData = {
    vertices: s2Verts,
    baseCenter: s2Center,
    fvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, tvDir),
  };
  const stage3: SolidStageData = {
    vertices: s3Verts,
    baseCenter: s3Center,
    fvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, tvDir),
  };

  const apexH = s2Verts[5].y;
  const edgeCDH = Math.max(s2Verts[2].y, s2Verts[3].y);

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP, Corner a on Right)',
      description: `Draw the Top View pentagon abcde (edge = ${round1(s)} mm, R = ${round1(R)} mm) with corner a on the right and opposite edge cd vertical on the left. Project up to draw the Front View triangle of axis height ${round1(h)} mm.`,
      formula: `R = ${round1(R)} mm, o₁' height = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Axis to θ = ${round1(thetaAxis)}° to HP (Base = ${round1(thetaBase)}°)`,
      description: `Pivot around resting corner a' on XY so the axis o₂'o₁' makes ${round1(thetaAxis)}° to HP (base makes ${round1(thetaBase)}° to HP). Project down with horizontal loci from Stage 1 TV to draw Stage 2 TV; apparent axis length = ${round1(axisTVL)} mm.`,
      formula: `TVL(axis) = ${round1(h)} cos(${round1(thetaAxis)}°) = ${round1(axisTVL)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Tilt TV of Axis Directly to β = ${round1(betaAxis)}° to XY`,
      description: `Because the problem gives the TOP VIEW inclination of the axis (${round1(betaAxis)}° to XY), no apparent-angle construction is needed. Place apex o₁ near VP on the right and reproduce Stage 2 TV with axis o₂o₁ inclined at ${round1(betaAxis)}° to XY.`,
      formula: `β(axis TV) = ${round1(betaAxis)}° directly`,
    },
    {
      stepNumber: 4,
      title: 'Project Final Front View (Base Faces Observer)',
      description: `Project a–e, o₂, and o₁ vertically up to meet horizontal height loci from Stage 2 FV. Because apex o₁ is towards VP and on the right, the base pentagon a'b'c'd'e' faces forward and is completely visible.`,
      formula: `o₁' H = ${round1(apexH)} mm, c'd' H = ${round1(edgeCDH)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Edge / Axis Height', value: `${round1(s)} mm / ${round1(h)} mm` },
    { label: 'θ (Axis) / Base to HP', value: `${round1(thetaAxis)}° / ${round1(thetaBase)}°` },
    { label: 'TVL of Axis (o₁o₂)', value: `${round1(axisTVL)} mm` },
    { label: 'β (Axis TV to XY)', value: `${round1(betaAxis)}° (Direct)` },
    { label: "Apex o₁' / Edge c'd' H", value: `${round1(apexH)} / ${round1(edgeCDH)} mm` },
    { label: 'Stage 3 Base Visibility', value: 'Fully Visible' },
  ];

  return {
    labels,
    edges,
    faces,
    stage1,
    stage2,
    stage3,
    thetaBase,
    axisTVL,
    circumradius: R,
    steps,
    metrics,
  };
}

export interface PrismStageData {
  vertices: Vec3[]; // 0..4 = bottom 1,2,3,4,5; 5..9 = top a,b,c,d,e
  bottomCenter: Vec3; // o2
  topCenter: Vec3; // o1
  fvVisible: boolean[];
  tvVisible: boolean[];
}

export interface Module2QA5Solution {
  bottomLabels: string[]; // ['1','2','3','4','5']
  topLabels: string[]; // ['a','b','c','d','e']
  edges: [number, number][];
  faces: number[][];
  stage1: PrismStageData;
  stage2: PrismStageData;
  stage3: PrismStageData;
  thetaBase: number; // 90 - thetaFace
  axisTVL: number; // axisHeight * cos(thetaFace)
  maxHeight: number; // highest corner d' in Stage 2/3
  faceEdgeHeight: number; // top of resting face a'(b') height in Stage 2/3
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule2QA5(p: Module2QA5Params): Module2QA5Solution {
  const s = Math.max(16, p.baseEdge);
  const h = Math.max(35, p.axisHeight);
  const thetaFace = Math.max(15, Math.min(75, p.thetaFace));
  const thetaBase = 90 - thetaFace;
  const phiEdge = Math.max(10, Math.min(80, p.phiEdge));

  const R = s / (2 * Math.sin(Math.PI / 5));
  const thetaRad = thetaFace * DEG2RAD;
  const phiRad = phiEdge * DEG2RAD;
  const axisTVL = h * Math.cos(thetaRad);

  // Vertices: 0..4 = bottom (1,2,3,4,5), 5..9 = top (a,b,c,d,e)
  // Edge 0-1 (1-2) is vertical on the RIGHT in Stage 1 TV (1 bottom-right, 2 top-right).
  // Edge 2-3 (3-4)? No: 1=0 (+36°), 2=1 (-36°), 3=2 (-108°), 4=3 (180°), 5=4 (+108°).
  const bottomLabels = ['1', '2', '3', '4', '5'];
  const topLabels = ['a', 'b', 'c', 'd', 'e'];
  const angles = [36, -36, -108, 180, 108].map((d) => d * DEG2RAD);

  const edges: [number, number][] = [
    // Bottom base 1-2-3-4-5
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    // Top base a-b-c-d-e
    [5, 6],
    [6, 7],
    [7, 8],
    [8, 9],
    [9, 5],
    // Longer vertical edges
    [0, 5],
    [1, 6],
    [2, 7],
    [3, 8],
    [4, 9],
  ];
  const faces: number[][] = [
    [4, 3, 2, 1, 0], // bottom 1-2-3-4-5 (outward normal points -y in Stage 1)
    [5, 6, 7, 8, 9], // top a-b-c-d-e (outward normal points +y in Stage 1)
    [0, 1, 6, 5], // face 1-2-b-a (resting edge face, right side)
    [1, 2, 7, 6],
    [2, 3, 8, 7],
    [3, 4, 9, 8],
    [4, 0, 5, 9],
  ];

  const xPivot = R * Math.cos(36 * DEG2RAD);
  const zCenter = 36;
  const s1VertsRaw: Vec3[] = [];
  for (let i = 0; i < 5; i++) {
    s1VertsRaw.push({
      x: R * Math.cos(angles[i]) - xPivot,
      y: 0,
      z: zCenter + R * Math.sin(angles[i]),
    });
  }
  for (let i = 0; i < 5; i++) {
    s1VertsRaw.push({
      x: R * Math.cos(angles[i]) - xPivot,
      y: h,
      z: zCenter + R * Math.sin(angles[i]),
    });
  }
  const s1BottomCenter: Vec3 = { x: -xPivot, y: 0, z: zCenter };
  const s1TopCenter: Vec3 = { x: -xPivot, y: h, z: zCenter };

  // STAGE 2: Tilt CW around resting edge 1-2 (at x=0, y=0) so face 1-2-b-a makes thetaFace above +X
  const rot2 = -(90 - thetaFace) * DEG2RAD;
  const cos2 = Math.cos(rot2);
  const sin2 = Math.sin(rot2);
  const toS2 = (v: Vec3): Vec3 => ({
    x: v.x * cos2 - v.y * sin2,
    y: v.x * sin2 + v.y * cos2,
    z: v.z,
  });
  const s2Verts = s1VertsRaw.map(toS2);
  const s2BottomCenter = toS2(s1BottomCenter);
  const s2TopCenter = toS2(s1TopCenter);

  // STAGE 3: Rotate rigidly on HP so resting edge 2->1 points down-right at true phiEdge to VP
  // (top pentagon abcde leans up-right towards VP; bottom pentagon 12345 faces observer in FV).
  const e21X = s2Verts[0].x - s2Verts[1].x;
  const e21Z = s2Verts[0].z - s2Verts[1].z;
  const eLen = Math.hypot(e21X, e21Z) || 1;
  const uE: Vec2 = { x: e21X / eLen, y: e21Z / eLen }; // (0, +1)
  const tE: Vec2 = { x: Math.cos(phiRad), y: Math.sin(phiRad) }; // down-right at phi to XY
  const cos3 = uE.x * tE.x + uE.y * tE.y;
  const sin3 = uE.x * tE.y - uE.y * tE.x;

  const rot3Raw = (v: Vec3): Vec3 => {
    const dx = v.x - s2Verts[1].x;
    const dz = v.z - s2Verts[1].z;
    return {
      x: dx * cos3 - dz * sin3,
      y: v.y,
      z: dx * sin3 + dz * cos3,
    };
  };
  const r3Verts = s2Verts.map(rot3Raw);
  const r3Bot = rot3Raw(s2BottomCenter);
  const r3Top = rot3Raw(s2TopCenter);

  const minZ3 = Math.min(...r3Verts.map((v) => v.z));
  const zShift3 = 10 - minZ3;
  const minX3 = Math.min(...r3Verts.map((v) => v.x));
  const maxX3 = Math.max(...r3Verts.map((v) => v.x));
  const midX3 = (minX3 + maxX3) * 0.5;
  const shiftS3 = (v: Vec3): Vec3 => ({ x: v.x - midX3, y: v.y, z: v.z + zShift3 });

  const s3Verts = r3Verts.map(shiftS3);
  const s3BottomCenter = shiftS3(r3Bot);
  const s3TopCenter = shiftS3(r3Top);

  const fvDir: Vec3 = { x: 0, y: 0, z: 1 };
  const tvDir: Vec3 = { x: 0, y: 1, z: 0 };

  const stage1: PrismStageData = {
    vertices: s1VertsRaw,
    bottomCenter: s1BottomCenter,
    topCenter: s1TopCenter,
    fvVisible: computeConvexEdgeVisibility(s1VertsRaw, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s1VertsRaw, faces, edges, tvDir),
  };
  const stage2: PrismStageData = {
    vertices: s2Verts,
    bottomCenter: s2BottomCenter,
    topCenter: s2TopCenter,
    fvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, tvDir),
  };
  const stage3: PrismStageData = {
    vertices: s3Verts,
    bottomCenter: s3BottomCenter,
    topCenter: s3TopCenter,
    fvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, tvDir),
  };

  const maxHeight = Math.max(...s2Verts.map((v) => v.y)); // d'
  const faceEdgeHeight = s2Verts[5].y; // a'(b')

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP, Edge 1–2 on Right)',
      description: `Start with Top View: regular pentagon (edge = ${round1(s)} mm, R = ${round1(R)} mm) with vertical edge 1–2 (a–b) on the right so it sits perpendicular to VP. Project upward to draw the Front View rectangle of height ${round1(h)} mm.`,
      formula: `R = ${round1(R)} mm, Prism height = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Rectangular Face 1–2–b–a to θ = ${round1(thetaFace)}° to HP`,
      description: `Keep resting edge 1'(2') on XY and tilt clockwise so the rectangular face 1–2–b–a (and axis o₂'o₁') makes ${round1(thetaFace)}° to HP. Project down with horizontal loci from Stage 1 TV to construct Stage 2 TV (top face abcde solid, back bottom edges dashed).`,
      formula: `Axis TVL = ${round1(h)} cos(${round1(thetaFace)}°) = ${round1(axisTVL)} mm, max H(d') = ${round1(maxHeight)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Tilt Resting Base Edge 1–2 Directly to φ = ${round1(phiEdge)}° to VP`,
      description: `Since resting base edge 1–2 lies completely in HP, its true length (${round1(s)} mm) and true angle φ = ${round1(phiEdge)}° appear directly in Top View (no β construction needed). Reproduce Stage 2 TV with edge 1–2 at ${round1(phiEdge)}° to XY.`,
      formula: `True φ(edge 1–2) = ${round1(phiEdge)}°`,
    },
    {
      stepNumber: 4,
      title: 'Project Final Front View (Exact Hidden-Edge Visibility)',
      description: `Project all 10 corners (1–5 and a–e) vertically up to meet horizontal height loci from Stage 2 FV. The lower pentagon 1'2'3'4'5' faces the observer and is fully visible; concealed edges of the upper/rear face are drawn dashed.`,
      formula: `a'(b') H = ${round1(faceEdgeHeight)} mm, d' H = ${round1(maxHeight)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Edge / Height', value: `${round1(s)} mm / ${round1(h)} mm` },
    { label: 'Face θ to HP / Base to HP', value: `${round1(thetaFace)}° / ${round1(thetaBase)}°` },
    { label: 'Edge 1–2 φ to VP', value: `${round1(phiEdge)}° (True)` },
    { label: 'Axis TVL (o₁o₂)', value: `${round1(axisTVL)} mm` },
    { label: "a'(b') / Highest d' H", value: `${round1(faceEdgeHeight)} / ${round1(maxHeight)} mm` },
  ];

  return {
    bottomLabels,
    topLabels,
    edges,
    faces,
    stage1,
    stage2,
    stage3,
    thetaBase,
    axisTVL,
    maxHeight,
    faceEdgeHeight,
    steps,
    metrics,
  };
}

export interface Module2QA6Solution {
  bottomLabels: string[]; // ['1','2','3','4','5','6']
  topLabels: string[]; // ['a','b','c','d','e','f']
  edges: [number, number][];
  faces: number[][];
  stage1: PrismStageData;
  stage2: PrismStageData;
  stage3: PrismStageData;
  thetaBase: number; // 90 - thetaAxis
  axisTL: number; // axisHeight
  axisTVL: number; // axisHeight * cos(thetaAxis)
  betaAxis: number; // sin^-1(sin(phiAxis) / cos(thetaAxis))
  maxHeight: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule2QA6(p: Module2QA6Params): Module2QA6Solution {
  const s = Math.max(12, p.baseEdge);
  const h = Math.max(25, p.axisHeight);
  const thetaAxis = Math.max(10, Math.min(72, p.thetaAxis));
  const maxPhi = Math.max(5, 89 - thetaAxis);
  const phiAxis = Math.max(5, Math.min(maxPhi, p.phiAxis));
  const thetaBase = 90 - thetaAxis;

  const R = s; // For regular hexagon, circumradius = base edge
  const thetaRad = thetaAxis * DEG2RAD;
  const phiRad = phiAxis * DEG2RAD;
  const axisTL = h;
  const axisTVL = h * Math.cos(thetaRad);
  const sinBeta = Math.min(0.9999, (axisTL * Math.sin(phiRad)) / Math.max(1e-4, axisTVL));
  const betaRad = Math.asin(sinBeta);
  const betaAxis = betaRad * RAD2DEG;

  // Vertices: 0..5 = bottom (1,2,3,4,5,6), 6..11 = top (a,b,c,d,e,f)
  // Edge 0-1 (1-2) is vertical on the RIGHT in Stage 1 TV (1 bottom-right, 2 top-right).
  const bottomLabels = ['1', '2', '3', '4', '5', '6'];
  const topLabels = ['a', 'b', 'c', 'd', 'e', 'f'];
  const angles = [30, -30, -90, -150, 150, 90].map((d) => d * DEG2RAD);

  const edges: [number, number][] = [];
  for (let i = 0; i < 6; i++) edges.push([i, (i + 1) % 6]);
  for (let i = 0; i < 6; i++) edges.push([i + 6, ((i + 1) % 6) + 6]);
  for (let i = 0; i < 6; i++) edges.push([i, i + 6]);

  const faces: number[][] = [
    [5, 4, 3, 2, 1, 0], // bottom 1..6 (-y normal in Stage 1)
    [6, 7, 8, 9, 10, 11], // top a..f (+y normal in Stage 1)
  ];
  for (let i = 0; i < 6; i++) {
    const nxt = (i + 1) % 6;
    faces.push([i, nxt, nxt + 6, i + 6]);
  }

  const xPivot = R * Math.cos(30 * DEG2RAD);
  const zCenter = 32;
  const s1VertsRaw: Vec3[] = [];
  for (let i = 0; i < 6; i++) {
    s1VertsRaw.push({
      x: R * Math.cos(angles[i]) - xPivot,
      y: 0,
      z: zCenter + R * Math.sin(angles[i]),
    });
  }
  for (let i = 0; i < 6; i++) {
    s1VertsRaw.push({
      x: R * Math.cos(angles[i]) - xPivot,
      y: h,
      z: zCenter + R * Math.sin(angles[i]),
    });
  }
  const s1BottomCenter: Vec3 = { x: -xPivot, y: 0, z: zCenter };
  const s1TopCenter: Vec3 = { x: -xPivot, y: h, z: zCenter };

  // STAGE 2: Tilt CW around resting edge 1-2 (at x=0, y=0) so axis o2->o1 makes thetaAxis above +X
  const rot2 = -(90 - thetaAxis) * DEG2RAD;
  const cos2 = Math.cos(rot2);
  const sin2 = Math.sin(rot2);
  const toS2 = (v: Vec3): Vec3 => ({
    x: v.x * cos2 - v.y * sin2,
    y: v.x * sin2 + v.y * cos2,
    z: v.z,
  });
  const s2Verts = s1VertsRaw.map(toS2);
  const s2BottomCenter = toS2(s1BottomCenter);
  const s2TopCenter = toS2(s1TopCenter);

  // STAGE 3: Rotate rigidly on HP so TV of axis o2->o1 points up-right at apparent β (+cos β, -sin β)
  // (top hexagon abcdef near VP on top-right; bottom hexagon 123456 faces observer in FV).
  const axS2 = s2TopCenter.x - s2BottomCenter.x;
  const azS2 = s2TopCenter.z - s2BottomCenter.z;
  const lenS2 = Math.hypot(axS2, azS2) || 1;
  const uAx: Vec2 = { x: axS2 / lenS2, y: azS2 / lenS2 };
  const tAx: Vec2 = { x: Math.cos(betaRad), y: -Math.sin(betaRad) };
  const cos3 = uAx.x * tAx.x + uAx.y * tAx.y;
  const sin3 = uAx.x * tAx.y - uAx.y * tAx.x;

  const rot3Raw = (v: Vec3): Vec3 => {
    const dx = v.x - s2BottomCenter.x;
    const dz = v.z - s2BottomCenter.z;
    return {
      x: dx * cos3 - dz * sin3,
      y: v.y,
      z: dx * sin3 + dz * cos3,
    };
  };
  const r3Verts = s2Verts.map(rot3Raw);
  const r3Bot = rot3Raw(s2BottomCenter);
  const r3Top = rot3Raw(s2TopCenter);

  const minZ3 = Math.min(...r3Verts.map((v) => v.z));
  const zShift3 = 10 - minZ3;
  const minX3 = Math.min(...r3Verts.map((v) => v.x));
  const maxX3 = Math.max(...r3Verts.map((v) => v.x));
  const midX3 = (minX3 + maxX3) * 0.5;
  const shiftS3 = (v: Vec3): Vec3 => ({ x: v.x - midX3, y: v.y, z: v.z + zShift3 });

  const s3Verts = r3Verts.map(shiftS3);
  const s3BottomCenter = shiftS3(r3Bot);
  const s3TopCenter = shiftS3(r3Top);

  const fvDir: Vec3 = { x: 0, y: 0, z: 1 };
  const tvDir: Vec3 = { x: 0, y: 1, z: 0 };

  const stage1: PrismStageData = {
    vertices: s1VertsRaw,
    bottomCenter: s1BottomCenter,
    topCenter: s1TopCenter,
    fvVisible: computeConvexEdgeVisibility(s1VertsRaw, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s1VertsRaw, faces, edges, tvDir),
  };
  const stage2: PrismStageData = {
    vertices: s2Verts,
    bottomCenter: s2BottomCenter,
    topCenter: s2TopCenter,
    fvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s2Verts, faces, edges, tvDir),
  };
  const stage3: PrismStageData = {
    vertices: s3Verts,
    bottomCenter: s3BottomCenter,
    topCenter: s3TopCenter,
    fvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, fvDir),
    tvVisible: computeConvexEdgeVisibility(s3Verts, faces, edges, tvDir),
  };

  const maxHeight = Math.max(...s2Verts.map((v) => v.y));

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP, Edge 1–2 on Right)',
      description: `Start with Top View: regular hexagon (edge = R = ${round1(s)} mm) with vertical edge 1–2 (a–b) on the right so it sits perpendicular to VP. Project upward to draw the Front View rectangle of height ${round1(h)} mm.`,
      formula: `R = ${round1(s)} mm, Axis TL = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Axis to θ = ${round1(thetaAxis)}° to HP (Base = ${round1(thetaBase)}°)`,
      description: `Keep resting edge 1'(2') on XY and tilt clockwise so axis o₂'o₁' makes ${round1(thetaAxis)}° to HP. Project down with horizontal loci from Stage 1 TV to draw Stage 2 TV; apparent axis length = ${round1(axisTVL)} mm.`,
      formula: `TVL(axis) = ${round1(h)} cos(${round1(thetaAxis)}°) = ${round1(axisTVL)} mm, max H = ${round1(maxHeight)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Find Apparent Angle β = ${round1(betaAxis)}° from True φ = ${round1(phiAxis)}°`,
      description: `Because φ = ${round1(phiAxis)}° is the TRUE inclination of the axis to VP, lay off TL = ${round1(axisTL)} mm at ${round1(phiAxis)}° from o₁ to locate the locus of o₂. Cut this locus with an arc of Stage 2 TVL (${round1(axisTVL)} mm) to obtain β = ${round1(betaAxis)}°.`,
      formula: `β = sin⁻¹(sin ${round1(phiAxis)}° / cos ${round1(thetaAxis)}°) = ${round1(betaAxis)}°`,
    },
    {
      stepNumber: 4,
      title: 'Complete Stage 3 Top View & Final Front View',
      description: `Reproduce Stage 2 TV with axis o₂o₁ aligned along the β = ${round1(betaAxis)}° line. Project all 12 corners vertically up to intersect horizontal height loci from Stage 2 FV; the lower base 1'2'3'4'5'6' faces the observer and is fully visible.`,
      formula: `Max height d'(e') = ${round1(maxHeight)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Edge / Axis TL', value: `${round1(s)} mm / ${round1(h)} mm` },
    { label: 'θ / φ (True)', value: `${round1(thetaAxis)}° / ${round1(phiAxis)}°` },
    { label: 'Stage 2 TVL (o₁o₂)', value: `${round1(axisTVL)} mm` },
    { label: 'β (Apparent in TV)', value: `${round1(betaAxis)}°` },
    { label: "Highest Corner H", value: `${round1(maxHeight)} mm` },
  ];

  return {
    bottomLabels,
    topLabels,
    edges,
    faces,
    stage1,
    stage2,
    stage3,
    thetaBase,
    axisTL,
    axisTVL,
    betaAxis,
    maxHeight,
    steps,
    metrics,
  };
}

export interface CylinderStageData {
  botBasePoints: Vec3[]; // 8 equally spaced bottom points 1..8
  topBasePoints: Vec3[]; // 8 equally spaced top points a..h
  botRing: Vec3[]; // 36 smooth bottom ring points
  topRing: Vec3[]; // 36 smooth top ring points
  botCenter: Vec3; // o2
  topCenter: Vec3; // o1
  botRingFvVis: boolean[];
  botRingTvVis: boolean[];
  topRingFvVis: boolean[];
  topRingTvVis: boolean[];
  genFvVis: boolean[];
  genTvVis: boolean[];
  fvTangents: [number, number] | null; // indices into ring arrays for outer parallel contour generators
  tvTangents: [number, number] | null;
}

export interface Module2QA7Solution {
  bottomLabels: string[]; // ['1','2','3','4','5','6','7','8']
  topLabels: string[]; // ['a','b','c','d','e','f','g','h']
  stage1: CylinderStageData;
  stage2: CylinderStageData;
  stage3: CylinderStageData;
  thetaBase: number;
  axisTL: number;
  axisTVL: number;
  betaAxis: number;
  maxHeight: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function computeCylinderTangents(
  botCenter: Vec3,
  topCenter: Vec3,
  botRing: Vec3[],
  view: 'fv' | 'tv'
): [number, number] | null {
  const proj = (v: Vec3): Vec2 => (view === 'fv' ? { x: v.x, y: v.y } : { x: v.x, y: v.z });
  const cB = proj(botCenter);
  const cT = proj(topCenter);
  const axX = cT.x - cB.x;
  const axY = cT.y - cB.y;
  const axLen = Math.hypot(axX, axY);
  if (axLen < 1e-2) return null;
  // Perpendicular to projected axis
  const px = -axY / axLen;
  const py = axX / axLen;

  let minD = Infinity;
  let maxD = -Infinity;
  let minIdx = 0;
  let maxIdx = 0;
  for (let i = 0; i < botRing.length; i++) {
    const p = proj(botRing[i]);
    const d = (p.x - cB.x) * px + (p.y - cB.y) * py;
    if (d < minD) {
      minD = d;
      minIdx = i;
    }
    if (d > maxD) {
      maxD = d;
      maxIdx = i;
    }
  }
  return [minIdx, maxIdx];
}

function buildCylinderStage(
  botBasePoints: Vec3[],
  topBasePoints: Vec3[],
  botRing: Vec3[],
  topRing: Vec3[],
  botCenter: Vec3,
  topCenter: Vec3,
  R: number
): CylinderStageData {
  const axX = topCenter.x - botCenter.x;
  const axY = topCenter.y - botCenter.y;
  const axZ = topCenter.z - botCenter.z;
  const axLen = Math.hypot(axX, axY, axZ) || 1;
  const topNormal: Vec3 = { x: axX / axLen, y: axY / axLen, z: axZ / axLen };
  const botNormal: Vec3 = { x: -topNormal.x, y: -topNormal.y, z: -topNormal.z };

  const botFacesFV = botNormal.z >= -1e-4;
  const botFacesTV = botNormal.y >= -1e-4;
  const topFacesFV = topNormal.z >= -1e-4;
  const topFacesTV = topNormal.y >= -1e-4;

  const radNormal = (pt: Vec3, ctr: Vec3): Vec3 => ({
    x: (pt.x - ctr.x) / (R || 1),
    y: (pt.y - ctr.y) / (R || 1),
    z: (pt.z - ctr.z) / (R || 1),
  });

  const nR = botRing.length;
  const botRingFvVis: boolean[] = [];
  const botRingTvVis: boolean[] = [];
  const topRingFvVis: boolean[] = [];
  const topRingTvVis: boolean[] = [];

  for (let i = 0; i < nR; i++) {
    const nxt = (i + 1) % nR;
    const bMid: Vec3 = {
      x: (botRing[i].x + botRing[nxt].x) * 0.5,
      y: (botRing[i].y + botRing[nxt].y) * 0.5,
      z: (botRing[i].z + botRing[nxt].z) * 0.5,
    };
    const bn = radNormal(bMid, botCenter);
    botRingFvVis.push(botFacesFV || bn.z >= -1e-4);
    botRingTvVis.push(botFacesTV || bn.y >= -1e-4);

    const tMid: Vec3 = {
      x: (topRing[i].x + topRing[nxt].x) * 0.5,
      y: (topRing[i].y + topRing[nxt].y) * 0.5,
      z: (topRing[i].z + topRing[nxt].z) * 0.5,
    };
    const tn = radNormal(tMid, topCenter);
    topRingFvVis.push(topFacesFV || tn.z >= -1e-4);
    topRingTvVis.push(topFacesTV || tn.y >= -1e-4);
  }

  const genFvVis = botBasePoints.map((pt) => radNormal(pt, botCenter).z >= -1e-4);
  const genTvVis = botBasePoints.map((pt) => radNormal(pt, botCenter).y >= -1e-4);

  return {
    botBasePoints,
    topBasePoints,
    botRing,
    topRing,
    botCenter,
    topCenter,
    botRingFvVis,
    botRingTvVis,
    topRingFvVis,
    topRingTvVis,
    genFvVis,
    genTvVis,
    fvTangents: computeCylinderTangents(botCenter, topCenter, botRing, 'fv'),
    tvTangents: computeCylinderTangents(botCenter, topCenter, botRing, 'tv'),
  };
}

export function solveModule2QA7(p: Module2QA7Params): Module2QA7Solution {
  const D = Math.max(20, p.diameter);
  const R = D / 2;
  const h = Math.max(30, p.axisHeight);
  const thetaAxis = Math.max(10, Math.min(72, p.thetaAxis));
  const maxPhi = Math.max(5, 89 - thetaAxis);
  const phiAxis = Math.max(5, Math.min(maxPhi, p.phiAxis));
  const thetaBase = 90 - thetaAxis;

  const thetaRad = thetaAxis * DEG2RAD;
  const phiRad = phiAxis * DEG2RAD;
  const axisTL = h;
  const axisTVL = h * Math.cos(thetaRad);
  const sinBeta = Math.min(0.9999, (axisTL * Math.sin(phiRad)) / Math.max(1e-4, axisTVL));
  const betaRad = Math.asin(sinBeta);
  const betaAxis = betaRad * RAD2DEG;

  const bottomLabels = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const topLabels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const zCenter = 32;

  const mkPt = (ang: number, y: number): Vec3 => ({
    x: R * Math.cos(ang) - R, // point 1/a (ang=0) sits at x=0 (pivot)
    y,
    z: zCenter - R * Math.sin(ang), // ang=90° -> c/3 (top, closer to XY)
  });

  const s1BotBase: Vec3[] = [];
  const s1TopBase: Vec3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    s1BotBase.push(mkPt(a, 0));
    s1TopBase.push(mkPt(a, h));
  }
  const ringCount = 36;
  const s1BotRing: Vec3[] = [];
  const s1TopRing: Vec3[] = [];
  for (let i = 0; i < ringCount; i++) {
    const a = (i * 2 * Math.PI) / ringCount;
    s1BotRing.push(mkPt(a, 0));
    s1TopRing.push(mkPt(a, h));
  }
  const s1BotC: Vec3 = { x: -R, y: 0, z: zCenter };
  const s1TopC: Vec3 = { x: -R, y: h, z: zCenter };

  // STAGE 2: Tilt CW around point 1 (0,0) on XY so axis o2->o1 makes thetaAxis above +X
  const rot2 = -(90 - thetaAxis) * DEG2RAD;
  const cos2 = Math.cos(rot2);
  const sin2 = Math.sin(rot2);
  const toS2 = (v: Vec3): Vec3 => ({
    x: v.x * cos2 - v.y * sin2,
    y: v.x * sin2 + v.y * cos2,
    z: v.z,
  });
  const s2BotBase = s1BotBase.map(toS2);
  const s2TopBase = s1TopBase.map(toS2);
  const s2BotRing = s1BotRing.map(toS2);
  const s2TopRing = s1TopRing.map(toS2);
  const s2BotC = toS2(s1BotC);
  const s2TopC = toS2(s1TopC);

  // STAGE 3: Rotate rigidly on HP so TV of axis o2->o1 points up-right at apparent β (+cos β, -sin β)
  const axS2 = s2TopC.x - s2BotC.x;
  const azS2 = s2TopC.z - s2BotC.z;
  const lenS2 = Math.hypot(axS2, azS2) || 1;
  const uAx: Vec2 = { x: axS2 / lenS2, y: azS2 / lenS2 };
  const tAx: Vec2 = { x: Math.cos(betaRad), y: -Math.sin(betaRad) };
  const cos3 = uAx.x * tAx.x + uAx.y * tAx.y;
  const sin3 = uAx.x * tAx.y - uAx.y * tAx.x;

  const rot3Raw = (v: Vec3): Vec3 => {
    const dx = v.x - s2BotC.x;
    const dz = v.z - s2BotC.z;
    return {
      x: dx * cos3 - dz * sin3,
      y: v.y,
      z: dx * sin3 + dz * cos3,
    };
  };
  const r3BotBase = s2BotBase.map(rot3Raw);
  const r3TopBase = s2TopBase.map(rot3Raw);
  const r3BotRing = s2BotRing.map(rot3Raw);
  const r3TopRing = s2TopRing.map(rot3Raw);
  const r3BotC = rot3Raw(s2BotC);
  const r3TopC = rot3Raw(s2TopC);

  const allR3 = [...r3BotRing, ...r3TopRing];
  const minZ3 = Math.min(...allR3.map((v) => v.z));
  const zShift3 = 10 - minZ3;
  const minX3 = Math.min(...allR3.map((v) => v.x));
  const maxX3 = Math.max(...allR3.map((v) => v.x));
  const midX3 = (minX3 + maxX3) * 0.5;
  const shiftS3 = (v: Vec3): Vec3 => ({ x: v.x - midX3, y: v.y, z: v.z + zShift3 });

  const s3BotBase = r3BotBase.map(shiftS3);
  const s3TopBase = r3TopBase.map(shiftS3);
  const s3BotRing = r3BotRing.map(shiftS3);
  const s3TopRing = r3TopRing.map(shiftS3);
  const s3BotC = shiftS3(r3BotC);
  const s3TopC = shiftS3(r3TopC);

  const stage1 = buildCylinderStage(s1BotBase, s1TopBase, s1BotRing, s1TopRing, s1BotC, s1TopC, R);
  const stage2 = buildCylinderStage(s2BotBase, s2TopBase, s2BotRing, s2TopRing, s2BotC, s2TopC, R);
  const stage3 = buildCylinderStage(s3BotBase, s3TopBase, s3BotRing, s3TopRing, s3BotC, s3TopC, R);

  const maxHeight = Math.max(...s2TopRing.map((v) => v.y));

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ HP, 8 Equal Divisions)',
      description: `Draw the Top View circle of diameter Ø${round1(D)} mm (R = ${round1(R)} mm) and divide it into 8 equal parts: 1–8 (bottom) and a–h (top). Project upward to draw the Front View rectangle of height ${round1(h)} mm.`,
      formula: `Ø = ${round1(D)} mm, Axis TL = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Axis to θ = ${round1(thetaAxis)}° to HP (Base = ${round1(thetaBase)}°)`,
      description: `Pivot clockwise around point 1' on XY so axis o₂'o₁' makes ${round1(thetaAxis)}° to HP. Project down with horizontal loci from Stage 1 TV to draw the two elliptical ends joined by parallel tangent contour generators.`,
      formula: `TVL(axis) = ${round1(h)} cos(${round1(thetaAxis)}°) = ${round1(axisTVL)} mm, max H = ${round1(maxHeight)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Find Apparent Angle β = ${round1(betaAxis)}° from True φ = ${round1(phiAxis)}°`,
      description: `Since φ = ${round1(phiAxis)}° is the TRUE inclination of the axis to VP, lay off TL = ${round1(axisTL)} mm at ${round1(phiAxis)}° from o₁ to locate the locus of o₂. Cut this locus with an arc of Stage 2 TVL (${round1(axisTVL)} mm) to get β = ${round1(betaAxis)}°.`,
      formula: `β = sin⁻¹(sin ${round1(phiAxis)}° / cos ${round1(thetaAxis)}°) = ${round1(betaAxis)}°`,
    },
    {
      stepNumber: 4,
      title: 'Complete Stage 3 Top View & Final Front View',
      description: `Reproduce Stage 2 TV with axis o₂o₁ aligned along β = ${round1(betaAxis)}°. Project all 8 generators and both ellipses up to meet Stage 2 FV height loci — the bottom circle 1'–8' faces forward (fully visible) while the hidden rear arc of the top circle is dashed.`,
      formula: `Max height e' = ${round1(maxHeight)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base Ø / Axis TL', value: `${round1(D)} mm / ${round1(h)} mm` },
    { label: 'θ / φ (True)', value: `${round1(thetaAxis)}° / ${round1(phiAxis)}°` },
    { label: 'Stage 2 TVL (o₁o₂)', value: `${round1(axisTVL)} mm` },
    { label: 'β (Apparent in TV)', value: `${round1(betaAxis)}°` },
    { label: "Highest Point e' H", value: `${round1(maxHeight)} mm` },
  ];

  return {
    bottomLabels,
    topLabels,
    stage1,
    stage2,
    stage3,
    thetaBase,
    axisTL,
    axisTVL,
    betaAxis,
    maxHeight,
    steps,
    metrics,
  };
}

// =============================================================================
// MODULE 2 QUESTION 8: RECTANGULAR PRISM RESTING ON VP (25×35mm, H=50mm)
// =============================================================================
export interface Module2QA8Solution {
  bottomLabels: string[]; // ['1','2','3','4'] (resting base on VP)
  topLabels: string[]; // ['a','b','c','d'] (front end face visible in FV)
  edges: [number, number][];
  faces: number[][];
  stage1: PrismStageData;
  stage2: PrismStageData;
  stage3: PrismStageData;
  phiBase: number; // 90 - phiAxis
  axisFVL: number; // h * cos(phiAxis)
  maxHeight: number;
  maxDepth: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule2QA8(p: Module2QA8Params): Module2QA8Solution {
  const W = Math.max(12, p.baseWidth); // shorter edge (25)
  const L = Math.max(16, p.baseLength); // longer resting edge (35)
  const h = Math.max(25, p.axisHeight); // height (50)
  const phiAxis = Math.max(10, Math.min(75, p.phiAxis)); // 35° to VP
  const thetaEdge = Math.max(10, Math.min(80, p.thetaEdge)); // 45° to HP
  const phiBase = 90 - phiAxis;

  const bottomLabels = ['1', '2', '3', '4'];
  const topLabels = ['a', 'b', 'c', 'd'];

  // Resting base 1-2-3-4 sits ON VP (z=0), edge 1-4 is vertical at x=0 (length L)
  // Front end face a-b-c-d is at z=h (facing observer +z)
  // Non-reflected geometry: 1-2 extends along -X so Stage 2 rotation keeps entire solid in front of VP (z >= 0)
  const s1Verts: Vec3[] = [
    { x: 0, y: 0, z: 0 }, // 0: 1 (pivot on VP)
    { x: -W, y: 0, z: 0 }, // 1: 2
    { x: -W, y: L, z: 0 }, // 2: 3
    { x: 0, y: L, z: 0 }, // 3: 4 (top of resting longer edge on VP)
    { x: 0, y: 0, z: h }, // 4: a
    { x: -W, y: 0, z: h }, // 5: b
    { x: -W, y: L, z: h }, // 6: c
    { x: 0, y: L, z: h }, // 7: d
  ];
  const s1BotC: Vec3 = { x: -W * 0.5, y: L * 0.5, z: 0 };
  const s1TopC: Vec3 = { x: -W * 0.5, y: L * 0.5, z: h };

  // Outward CCW faces
  const faces: number[][] = [
    [0, 1, 2, 3], // 0: base 1-2-3-4 (normal 0,0,-1)
    [4, 7, 6, 5], // 1: end a-b-c-d (normal 0,0,+1)
    [0, 4, 5, 1], // 2: bottom face 1-2-b-a (normal 0,-1,0)
    [3, 2, 6, 7], // 3: top face 4-3-c-d (normal 0,+1,0)
    [0, 3, 7, 4], // 4: resting side face 1-4-d-a (normal +1,0,0)
    [1, 5, 6, 2], // 5: opposite side face 2-3-c-b (normal -1,0,0)
  ];

  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0], // base 1-2-3-4 (edge [3,0] = resting edge 1-4)
    [4, 5], [5, 6], [6, 7], [7, 4], // end a-b-c-d
    [0, 4], [1, 5], [2, 6], [3, 7], // longer axis edges
  ];

  const buildPrismStageVis = (verts: Vec3[]): { fvVisible: boolean[]; tvVisible: boolean[] } => {
    const faceFvVis = faces.map((f) => {
      const a = verts[f[0]];
      const b = verts[f[1]];
      const c = verts[f[2]];
      const ux = b.x - a.x, uy = b.y - a.y;
      const vx = c.x - a.x, vy = c.y - a.y;
      const nz = ux * vy - uy * vx;
      return nz >= -1e-4;
    });
    const faceTvVis = faces.map((f) => {
      const a = verts[f[0]];
      const b = verts[f[1]];
      const c = verts[f[2]];
      const ux = b.x - a.x, uz = b.z - a.z;
      const vx = c.x - a.x, vz = c.z - a.z;
      const ny = uz * vx - ux * vz;
      return ny >= -1e-4;
    });

    const fvVisible = edges.map(([e0, e1]) =>
      faces.some((f, fi) => faceFvVis[fi] && f.includes(e0) && f.includes(e1))
    );
    const tvVisible = edges.map(([e0, e1]) =>
      faces.some((f, fi) => faceTvVis[fi] && f.includes(e0) && f.includes(e1))
    );
    return { fvVisible, tvVisible };
  };

  // STAGE 2: Rotate in XZ plane by α = -(90 - phiAxis) (det = +1) around resting edge 1-4 (0, *, 0)
  // Axis (0, 1) -> (cos phiAxis, sin phiAxis), pointing RIGHT & FORWARD at phiAxis to VP
  const alpha2 = -(90 - phiAxis) * DEG2RAD;
  const c2 = Math.cos(alpha2);
  const s2 = Math.sin(alpha2);
  const toS2 = (v: Vec3): Vec3 => ({
    x: v.x * c2 - v.z * s2,
    y: v.y,
    z: v.x * s2 + v.z * c2,
  });
  const s2Verts = s1Verts.map(toS2);
  const s2BotC = toS2(s1BotC);
  const s2TopC = toS2(s1TopC);

  // STAGE 3: Rotate Stage 2 FV rigidly CCW by (90 - thetaEdge) about Z axis so edge 1'-4' makes thetaEdge to HP
  // Visible end face a'b'c'd' moves UP (away from HP) and stays on the RIGHT side of viewer
  const rot3 = (90 - thetaEdge) * DEG2RAD;
  const c3 = Math.cos(rot3);
  const s3 = Math.sin(rot3);
  const r3Raw = (v: Vec3): Vec3 => ({
    x: v.x * c3 - v.y * s3,
    y: v.x * s3 + v.y * c3,
    z: v.z,
  });
  const r3Verts = s2Verts.map(r3Raw);
  const r3BotC = r3Raw(s2BotC);
  const r3TopC = r3Raw(s2TopC);

  const minY3 = Math.min(...r3Verts.map((v) => v.y));
  const yShift3 = 8 - minY3; // lift cleanly above HP (away from HP)
  const minX3 = Math.min(...r3Verts.map((v) => v.x));
  const maxX3 = Math.max(...r3Verts.map((v) => v.x));
  const midX3 = (minX3 + maxX3) * 0.5;
  const shiftS3 = (v: Vec3): Vec3 => ({ x: v.x - midX3, y: v.y + yShift3, z: v.z });

  const s3Verts = r3Verts.map(shiftS3);
  const s3BotC = shiftS3(r3BotC);
  const s3TopC = shiftS3(r3TopC);

  const s1Vis = buildPrismStageVis(s1Verts);
  const s2Vis = buildPrismStageVis(s2Verts);
  const s3Vis = buildPrismStageVis(s3Verts);

  const stage1: PrismStageData = {
    vertices: s1Verts,
    bottomCenter: s1BotC,
    topCenter: s1TopC,
    ...s1Vis,
  };
  const stage2: PrismStageData = {
    vertices: s2Verts,
    bottomCenter: s2BotC,
    topCenter: s2TopC,
    ...s2Vis,
  };
  const stage3: PrismStageData = {
    vertices: s3Verts,
    bottomCenter: s3BotC,
    topCenter: s3TopC,
    ...s3Vis,
  };

  const axisFVL = h * Math.cos(phiAxis * DEG2RAD);
  const maxHeight = Math.max(...s3Verts.map((v) => v.y));
  const maxDepth = Math.max(...s2Verts.map((v) => v.z));

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Stage 1 — Simple Position (Axis ⊥ VP, Start with Front View)',
      description: `Because the axis is perpendicular to VP, start with the Front View rectangle (${round1(W)} mm wide × ${round1(L)} mm tall) so the resting longer base edge 1'4' (${round1(L)} mm) is vertical. Project down to the Top View rectangle (${round1(W)} × ${round1(h)} mm) with base 1–2–3–4 on XY (VP).`,
      formula: `Base = ${round1(W)}×${round1(L)} mm, Height = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Stage 2 — Tilt Axis to φ = ${round1(phiAxis)}° to VP (Base = ${round1(phiBase)}°)`,
      description: `Reproduce the Top View pivoting on resting edge 1(4) on XY so axis o₂o₁ makes ${round1(phiAxis)}° to VP (end face abcd to the right). Project upward with horizontal loci from Stage 1 FV to draw Stage 2 FV — edge 1'4' remains true length (${round1(L)} mm) and edge 2'3' is hidden.`,
      formula: `FVL(axis) = ${round1(h)} cos(${round1(phiAxis)}°) = ${round1(axisFVL)} mm`,
    },
    {
      stepNumber: 3,
      title: `Stage 3 — Tilt Resting Edge 1'4' to θ = ${round1(thetaEdge)}° to HP`,
      description: `Since edge 1'4' is parallel to VP (true length ${round1(L)} mm in Stage 2 FV), reproduce Stage 2 FV directly with edge 1'4' inclined at ${round1(thetaEdge)}° to XY, keeping the visible end face a'b'c'd' high (away from HP) and on the right. Project down to meet Stage 2 TV depth loci for the final Top View.`,
      formula: `True edge tilt θ = ${round1(thetaEdge)}° (no β needed)`,
    },
    {
      stepNumber: 4,
      title: 'Determine Hidden Edges in Final FV & TV',
      description: `In Stage 3 FV, end face a'b'c'd' faces forward (fully visible) and hidden edges meet at rear corner 2' (dashed). In Stage 3 TV, resting edge 1–4 lies on XY and all three edges meeting at hidden bottom corner 1 (1–2, 1–4, 1–a) are dashed.`,
      formula: `Max height d' = ${round1(maxHeight)} mm, max depth c = ${round1(maxDepth)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base / Height', value: `${round1(W)}×${round1(L)} / ${round1(h)} mm` },
    { label: 'φ (Axis to VP)', value: `${round1(phiAxis)}° (base ${round1(phiBase)}°)` },
    { label: 'Stage 2 FVL (o₁o₂)', value: `${round1(axisFVL)} mm` },
    { label: 'θ (Edge 1–4 to HP)', value: `${round1(thetaEdge)}° (True)` },
    { label: "Max H (d') / Depth (c)", value: `${round1(maxHeight)} / ${round1(maxDepth)} mm` },
  ];

  return {
    bottomLabels,
    topLabels,
    edges,
    faces,
    stage1,
    stage2,
    stage3,
    phiBase,
    axisFVL,
    maxHeight,
    maxDepth,
    steps,
    metrics,
  };
}

// =============================================================================
// MODULE 3 CONCEPT 1: 4 TYPES OF CUTTING PLANES (HSP, VSP, AIP, AVP)
// =============================================================================
export interface Module3CuttingPlaneSolution {
  planeTitle: string;
  planeRule: string;
  traceLabel: 'VT' | 'HT';
  traceView: 'FV' | 'TV';
  trueShapeLocation: string;
  angleSymbol: 'θ' | 'φ' | null;
  effectiveAngle: number;
  planePoint: Vec3;
  planeNormal: Vec3;
  planeU: Vec3; // tangent along trace
  planeV: Vec3; // second in-plane axis
  solidVertices: Vec3[];
  solidEdges: [number, number][];
  retainedPolys: Vec3[][];
  removedPolys: Vec3[][];
  sectionPolygon3D: Vec3[];
  trueShape2D: Vec2[];
  trueShapeWidth: number;
  trueShapeHeight: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function clipPolyHalfSpace(poly: Vec3[], p0: Vec3, n: Vec3, keepSign: -1 | 1): Vec3[] {
  // keeps points where keepSign * dot(v - p0, n) >= 0
  if (poly.length === 0) return [];
  const out: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = keepSign * dot3(sub3(a, p0), n);
    const db = keepSign * dot3(sub3(b, p0), n);
    const inA = da >= -1e-5;
    const inB = db >= -1e-5;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const denom = da - db;
      const t = Math.abs(denom) > 1e-8 ? da / denom : 0;
      out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) });
    } else if (!inA && inB) {
      const denom = da - db;
      const t = Math.abs(denom) > 1e-8 ? da / denom : 0;
      out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) });
      out.push(b);
    }
  }
  return out;
}

export function solveModule3CuttingPlanes(p: Module3CuttingPlaneParams): Module3CuttingPlaneSolution {
  const zC = 36;
  const h = 60;
  let solidVertices: Vec3[] = [];
  let faces: number[][] = [];
  let solidEdges: [number, number][] = [];

  if (p.solid === 'square_prism') {
    const s = 18; // 36 x 36 mm
    solidVertices = [
      { x: -s, y: 0, z: zC - s },
      { x: s, y: 0, z: zC - s },
      { x: s, y: 0, z: zC + s },
      { x: -s, y: 0, z: zC + s },
      { x: -s, y: h, z: zC - s },
      { x: s, y: h, z: zC - s },
      { x: s, y: h, z: zC + s },
      { x: -s, y: h, z: zC + s },
    ];
    faces = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ];
    solidEdges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
  } else if (p.solid === 'hexagonal_prism') {
    const r = 20;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      solidVertices.push({ x: r * Math.cos(a), y: 0, z: zC - r * Math.sin(a) });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      solidVertices.push({ x: r * Math.cos(a), y: h, z: zC - r * Math.sin(a) });
    }
    faces.push([0, 1, 2, 3, 4, 5]);
    faces.push([11, 10, 9, 8, 7, 6]);
    for (let i = 0; i < 6; i++) {
      const nxt = (i + 1) % 6;
      faces.push([i, i + 6, nxt + 6, nxt]);
      solidEdges.push([i, nxt], [i + 6, nxt + 6], [i, i + 6]);
    }
  } else if (p.solid === 'square_pyramid') {
    const s = 21; // 42 x 42 mm
    solidVertices = [
      { x: -s, y: 0, z: zC - s },
      { x: s, y: 0, z: zC - s },
      { x: s, y: 0, z: zC + s },
      { x: -s, y: 0, z: zC + s },
      { x: 0, y: 62, z: zC }, // apex
    ];
    faces = [
      [0, 3, 2, 1],
      [0, 1, 4],
      [1, 2, 4],
      [2, 3, 4],
      [3, 0, 4],
    ];
    solidEdges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [0, 4], [1, 4], [2, 4], [3, 4],
    ];
  } else {
    // cylinder (24 segments)
    const r = 18;
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a = (i * 2 * Math.PI) / segs;
      solidVertices.push({ x: r * Math.cos(a), y: 0, z: zC - r * Math.sin(a) });
    }
    for (let i = 0; i < segs; i++) {
      const a = (i * 2 * Math.PI) / segs;
      solidVertices.push({ x: r * Math.cos(a), y: h, z: zC - r * Math.sin(a) });
    }
    const botF: number[] = [];
    const topF: number[] = [];
    for (let i = 0; i < segs; i++) {
      botF.push(i);
      topF.push(segs + segs - 1 - i);
      const nxt = (i + 1) % segs;
      faces.push([i, i + segs, nxt + segs, nxt]);
      solidEdges.push([i, nxt], [i + segs, nxt + segs]);
      if (i % 3 === 0) solidEdges.push([i, i + segs]);
    }
    faces.push(botF, topF);
  }

  let planeTitle = '';
  let planeRule = '';
  let traceLabel: 'VT' | 'HT' = 'VT';
  let traceView: 'FV' | 'TV' = 'FV';
  let trueShapeLocation = '';
  let angleSymbol: 'θ' | 'φ' | null = null;
  let effectiveAngle = 0;
  let planePoint: Vec3 = { x: 0, y: p.cutHeight, z: zC };
  let planeNormal: Vec3 = { x: 0, y: 1, z: 0 };
  let planeU: Vec3 = { x: 1, y: 0, z: 0 };
  let planeV: Vec3 = { x: 0, y: 0, z: 1 };

  if (p.planeType === 'horizontal') {
    planeTitle = 'Horizontal Section Plane (HSP)';
    planeRule = 'Perpendicular to VP & Parallel to HP';
    traceLabel = 'VT';
    traceView = 'FV';
    trueShapeLocation = 'Directly in Top View (TV)';
    angleSymbol = null;
    effectiveAngle = 0;
    planePoint = { x: 0, y: p.cutHeight, z: zC };
    planeNormal = { x: 0, y: 1, z: 0 };
    planeU = { x: 1, y: 0, z: 0 };
    planeV = { x: 0, y: 0, z: 1 };
  } else if (p.planeType === 'vertical') {
    planeTitle = 'Vertical Section Plane (VSP)';
    planeRule = 'Perpendicular to HP & Parallel to VP';
    traceLabel = 'HT';
    traceView = 'TV';
    trueShapeLocation = 'Directly in Front View (FV)';
    angleSymbol = null;
    effectiveAngle = 0;
    planePoint = { x: 0, y: h * 0.5, z: p.cutDepth };
    planeNormal = { x: 0, y: 0, z: 1 };
    planeU = { x: 1, y: 0, z: 0 };
    planeV = { x: 0, y: 1, z: 0 };
  } else if (p.planeType === 'aip') {
    effectiveAngle = Math.max(10, Math.min(70, p.angle));
    const th = effectiveAngle * DEG2RAD;
    planeTitle = 'Auxiliary Inclined Plane (AIP)';
    planeRule = `Perpendicular to VP & Inclined θ = ${round1(effectiveAngle)}° to HP`;
    traceLabel = 'VT';
    traceView = 'FV';
    trueShapeLocation = 'Auxiliary Plane (X₁Y₁ ∥ VT)';
    angleSymbol = 'θ';
    planePoint = { x: 0, y: p.cutHeight, z: zC };
    planeNormal = { x: -Math.sin(th), y: Math.cos(th), z: 0 };
    planeU = { x: Math.cos(th), y: Math.sin(th), z: 0 };
    planeV = { x: 0, y: 0, z: 1 };
  } else {
    // avp
    effectiveAngle = Math.max(10, Math.min(70, p.angle));
    const ph = effectiveAngle * DEG2RAD;
    planeTitle = 'Auxiliary Vertical Plane (AVP)';
    planeRule = `Perpendicular to HP & Inclined φ = ${round1(effectiveAngle)}° to VP`;
    traceLabel = 'HT';
    traceView = 'TV';
    trueShapeLocation = 'Auxiliary Plane (X₁Y₁ ∥ HT)';
    angleSymbol = 'φ';
    planePoint = { x: 0, y: h * 0.5, z: p.cutDepth };
    planeNormal = { x: Math.sin(ph), y: 0, z: Math.cos(ph) };
    planeU = { x: Math.cos(ph), y: 0, z: -Math.sin(ph) };
    planeV = { x: 0, y: 1, z: 0 };
  }

  // Clip all faces against cutting plane
  const retainedPolys: Vec3[][] = [];
  const removedPolys: Vec3[][] = [];
  const rawSecPts: Vec3[] = [];

  faces.forEach((f) => {
    const poly = f.map((idx) => solidVertices[idx]);
    const ret = clipPolyHalfSpace(poly, planePoint, planeNormal, -1);
    const rem = clipPolyHalfSpace(poly, planePoint, planeNormal, 1);
    if (ret.length >= 3) {
      retainedPolys.push(ret);
      ret.forEach((pt) => {
        if (Math.abs(dot3(sub3(pt, planePoint), planeNormal)) < 1e-2) {
          rawSecPts.push(pt);
        }
      });
    }
    if (rem.length >= 3) removedPolys.push(rem);
  });

  // Deduplicate and sort section polygon CCW in plane (u, v)
  const uniqueSec: Vec3[] = [];
  rawSecPts.forEach((pt) => {
    if (!uniqueSec.some((u) => Math.hypot(u.x - pt.x, u.y - pt.y, u.z - pt.z) < 0.08)) {
      uniqueSec.push(pt);
    }
  });

  const secWithUV = uniqueSec.map((pt) => {
    const d = sub3(pt, planePoint);
    return { pt, u: dot3(d, planeU), v: dot3(d, planeV) };
  });
  const avgU = secWithUV.reduce((a, b) => a + b.u, 0) / Math.max(1, secWithUV.length);
  const avgV = secWithUV.reduce((a, b) => a + b.v, 0) / Math.max(1, secWithUV.length);
  secWithUV.sort((a, b) => Math.atan2(a.v - avgV, a.u - avgU) - Math.atan2(b.v - avgV, b.u - avgU));

  const sectionPolygon3D = secWithUV.map((s) => s.pt);
  const trueShape2D: Vec2[] = secWithUV.map((s) => ({ x: s.u - avgU, y: s.v - avgV }));

  const minU = trueShape2D.length ? Math.min(...trueShape2D.map((q) => q.x)) : 0;
  const maxU = trueShape2D.length ? Math.max(...trueShape2D.map((q) => q.x)) : 0;
  const minV = trueShape2D.length ? Math.min(...trueShape2D.map((q) => q.y)) : 0;
  const maxV = trueShape2D.length ? Math.max(...trueShape2D.map((q) => q.y)) : 0;
  const trueShapeWidth = maxU - minU;
  const trueShapeHeight = maxV - minV;

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: `Identify ${planeTitle}`,
      description: `${planeRule}. Because it is perpendicular to ${traceView === 'FV' ? 'VP' : 'HP'}, the entire cutting plane collapses into a single straight trace line (${traceLabel}) in the ${traceView === 'FV' ? 'Front View' : 'Top View'}.`,
      formula: `${traceLabel} in ${traceView}${angleSymbol ? ` at ${angleSymbol} = ${round1(effectiveAngle)}°` : ' ∥ XY'}`,
    },
    {
      stepNumber: 2,
      title: 'Locate Apparent Cut Points',
      description: `Mark where the ${traceLabel} cutting line intersects each solid edge in the ${traceView === 'FV' ? 'Front View' : 'Top View'}, then project those cut points perpendicular to XY into the ${traceView === 'FV' ? 'Top View' : 'Front View'} to form the hatched section.`,
      formula: `${sectionPolygon3D.length} cut vertices`,
    },
    {
      stepNumber: 3,
      title: 'Determine True Shape of Section',
      description:
        angleSymbol === null
          ? `Since the cutting plane is parallel to ${traceView === 'FV' ? 'HP' : 'VP'}, the hatched region in ${trueShapeLocation} IS already the True Shape!`
          : `Because the cutting plane is inclined at ${angleSymbol} = ${round1(effectiveAngle)}°, the projected section is foreshortened. Draw an auxiliary line X₁Y₁ parallel to ${traceLabel} and transfer distances from XY to obtain the True Shape.`,
      formula: `True Shape span ≈ ${round1(trueShapeWidth)} × ${round1(trueShapeHeight)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Plane Type', value: p.planeType.toUpperCase() === 'HORIZONTAL' ? 'HSP' : p.planeType.toUpperCase() === 'VERTICAL' ? 'VSP' : p.planeType.toUpperCase() },
    { label: 'Perpendicular To', value: traceView === 'FV' ? 'VP' : 'HP' },
    { label: 'Trace Shown In', value: `${traceLabel} in ${traceView}` },
    { label: 'Inclination', value: angleSymbol ? `${angleSymbol} = ${round1(effectiveAngle)}°` : '0° (Parallel)' },
    { label: 'True Shape', value: trueShapeLocation.replace('Directly in ', '').replace('Auxiliary Plane ', 'Aux ') },
  ];

  return {
    planeTitle,
    planeRule,
    traceLabel,
    traceView,
    trueShapeLocation,
    angleSymbol,
    effectiveAngle,
    planePoint,
    planeNormal,
    planeU,
    planeV,
    solidVertices,
    solidEdges,
    retainedPolys,
    removedPolys,
    sectionPolygon3D,
    trueShape2D,
    trueShapeWidth,
    trueShapeHeight,
    steps,
    metrics,
  };
}

// =============================================================================
// MODULE 3 QUESTION 1: SQUARE PRISM SECTION (40mm, 90mm, 30° VP, CUT 60° HP)
// =============================================================================
export interface CutPointData {
  label: string;
  p: Vec3;
  u: number; // along VT tangent
  zFromCenter: number; // perpendicular to VT (distance from axis plane)
}

export interface Module3QA1Solution {
  topLabels: string[]; // ['a','b','c','d']
  botLabels: string[]; // ['1','2','3','4']
  vertices: Vec3[]; // 0..3 bottom, 4..7 top
  edges: [number, number][];
  retainedPolys: Vec3[][];
  removedPolys: Vec3[][];
  topRemainingPoly: Vec3[]; // unhatched flat top portion (e.g. small corner triangle c)
  cutPoints: CutPointData[]; // ordered CCW in cutting plane
  sectionPolygon3D: Vec3[];
  planePoint: Vec3;
  planeNormal: Vec3;
  planeU: Vec3;
  cutHeight: number;
  zCenter: number;
  trueLengthSpan: number;
  trueWidthSpan: number;
  topChordLength: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule3QA1(p: Module3QA1Params): Module3QA1Solution {
  const a = Math.max(20, p.baseEdge);
  const s = a * 0.5;
  const h = Math.max(50, p.axisHeight);
  const faceAngle = Math.max(0, Math.min(85, p.faceAngle));
  const cutAngle = Math.max(15, Math.min(75, p.cutAngle));
  const distBelowTop = Math.max(5, Math.min(h - 15, p.distBelowTop));
  const cutHeight = h - distBelowTop;
  const zCenter = 36;

  const botLabels = ['1', '2', '3', '4'];
  const topLabels = ['a', 'b', 'c', 'd'];

  // Base square rotated CW by faceAngle so rectangular face makes faceAngle to VP
  const phiRad = faceAngle * DEG2RAD;
  const cP = Math.cos(phiRad);
  const sP = Math.sin(phiRad);
  const rotCorner = (x: number, dz: number, y: number): Vec3 => ({
    x: x * cP - dz * sP,
    y,
    z: zCenter + (x * sP + dz * cP),
  });

  // 0:a/1 (left-most), 1:b/2 (front-most), 2:c/3 (right-most), 3:d/4 (back-most)
  const vertices: Vec3[] = [
    rotCorner(-s, s, 0),
    rotCorner(s, s, 0),
    rotCorner(s, -s, 0),
    rotCorner(-s, -s, 0),
    rotCorner(-s, s, h),
    rotCorner(s, s, h),
    rotCorner(s, -s, h),
    rotCorner(-s, -s, h),
  ];

  const faces: number[][] = [
    [0, 3, 2, 1], // bottom 1-4-3-2
    [4, 5, 6, 7], // top a-b-c-d
    [0, 1, 5, 4], // face a-b-2-1
    [1, 2, 6, 5], // face b-c-3-2
    [2, 3, 7, 6], // face c-d-4-3
    [3, 0, 4, 7], // face d-a-1-4
  ];

  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  const thRad = cutAngle * DEG2RAD;
  const planePoint: Vec3 = { x: 0, y: cutHeight, z: zCenter };
  const planeNormal: Vec3 = { x: -Math.sin(thRad), y: Math.cos(thRad), z: 0 };
  const planeU: Vec3 = { x: Math.cos(thRad), y: Math.sin(thRad), z: 0 };

  const retainedPolys: Vec3[][] = [];
  const removedPolys: Vec3[][] = [];
  const rawCutPts: Vec3[] = [];
  let topRemainingPoly: Vec3[] = [];

  faces.forEach((f, fi) => {
    const poly = f.map((idx) => vertices[idx]);
    const ret = clipPolyHalfSpace(poly, planePoint, planeNormal, -1);
    const rem = clipPolyHalfSpace(poly, planePoint, planeNormal, 1);
    if (ret.length >= 3) {
      retainedPolys.push(ret);
      if (fi === 1) topRemainingPoly = ret;
      ret.forEach((pt) => {
        if (Math.abs(dot3(sub3(pt, planePoint), planeNormal)) < 1e-2) {
          rawCutPts.push(pt);
        }
      });
    }
    if (rem.length >= 3) removedPolys.push(rem);
  });

  const uniquePts: Vec3[] = [];
  rawCutPts.forEach((pt) => {
    if (!uniquePts.some((u) => Math.hypot(u.x - pt.x, u.y - pt.y, u.z - pt.z) < 0.08)) {
      uniquePts.push(pt);
    }
  });

  // Sort CCW in plane (u along VT, v = z - zCenter)
  const items = uniquePts.map((pt) => {
    const d = sub3(pt, planePoint);
    return { pt, u: dot3(d, planeU), zFromCenter: pt.z - zCenter };
  });
  const avgU = items.reduce((acc, q) => acc + q.u, 0) / Math.max(1, items.length);
  const avgZ = items.reduce((acc, q) => acc + q.zFromCenter, 0) / Math.max(1, items.length);
  items.sort((x, y) => Math.atan2(x.zFromCenter - avgZ, x.u - avgU) - Math.atan2(y.zFromCenter - avgZ, y.u - avgU));

  const cutPoints: CutPointData[] = items.map((q, idx) => ({
    label: String(idx + 1),
    p: q.pt,
    u: q.u,
    zFromCenter: q.zFromCenter,
  }));

  const sectionPolygon3D = cutPoints.map((c) => c.p);
  const minU = items.length ? Math.min(...items.map((q) => q.u)) : 0;
  const maxU = items.length ? Math.max(...items.map((q) => q.u)) : 0;
  const minZ = items.length ? Math.min(...items.map((q) => q.zFromCenter)) : 0;
  const maxZ = items.length ? Math.max(...items.map((q) => q.zFromCenter)) : 0;
  const trueLengthSpan = maxU - minU;
  const trueWidthSpan = maxZ - minZ;

  // Chord across untouched top face (if VT exits top face at y = h)
  const topChordPts = cutPoints.filter((cp) => Math.abs(cp.p.y - h) < 0.15);
  const topChordLength =
    topChordPts.length >= 2
      ? Math.hypot(
          topChordPts[0].p.x - topChordPts[1].p.x,
          topChordPts[0].p.z - topChordPts[1].p.z
        )
      : 0;

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Draw Simple Position (TV Square at 30° & FV Rectangle)',
      description: `Draw the Top View square of side ${round1(a)} mm with one edge inclined at ${round1(faceAngle)}° to XY (VP). Project upward to draw the Front View rectangle of height ${round1(h)} mm resting on HP.`,
      formula: `Base = ${round1(a)} mm, H = ${round1(h)} mm, Face ∠ VP = ${round1(faceAngle)}°`,
    },
    {
      stepNumber: 2,
      title: `Draw Cutting Plane Trace VT at θ = ${round1(cutAngle)}° to HP`,
      description: `Mark the axis point ${round1(distBelowTop)} mm below the top end (height y = ${round1(cutHeight)} mm). Draw the chain-dot-dot-dash trace VT through this point at ${round1(cutAngle)}° to XY.`,
      formula: `Cut point on axis: y = ${round1(h)} − ${round1(distBelowTop)} = ${round1(cutHeight)} mm`,
    },
    {
      stepNumber: 3,
      title: 'Complete Sectional Top View (Hatched Cut Region)',
      description: `Project all ${cutPoints.length} intersection points from VT downward into the Top View. Hatch the cut polygon inside the square; leave the uncut top corner triangle (${topChordLength > 0 ? `chord = ${round1(topChordLength)} mm` : 'none'}) unhatched.`,
      formula: `${cutPoints.length}-sided section polygon`,
    },
    {
      stepNumber: 4,
      title: 'Project Auxiliary True Shape on X₁Y₁ ∥ VT',
      description: `Draw an auxiliary reference line X₁Y₁ parallel to VT. Draw perpendicular projectors from each cut point on VT across X₁Y₁, transferring their exact distances from XY (from the Top View) to construct the True Shape.`,
      formula: `True Shape ≈ ${round1(trueLengthSpan)} × ${round1(trueWidthSpan)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Base / Height', value: `${round1(a)} mm / ${round1(h)} mm` },
    { label: 'Face ∠ VP / Cut ∠ HP', value: `${round1(faceAngle)}° / ${round1(cutAngle)}°` },
    { label: 'Cut on Axis (y)', value: `${round1(cutHeight)} mm (${round1(distBelowTop)} below top)` },
    { label: 'Section Shape', value: `${cutPoints.length}-sided polygon` },
    { label: 'True Shape Span', value: `${round1(trueLengthSpan)} × ${round1(trueWidthSpan)} mm` },
  ];

  return {
    topLabels,
    botLabels,
    vertices,
    edges,
    retainedPolys,
    removedPolys,
    topRemainingPoly,
    cutPoints,
    sectionPolygon3D,
    planePoint,
    planeNormal,
    planeU,
    cutHeight,
    zCenter,
    trueLengthSpan,
    trueWidthSpan,
    topChordLength,
    steps,
    metrics,
  };
}

// ============================================================================
// MODULE 3 CONCEPT 2: CONDITION OF BASE (PENTAGON 4 TYPES & HEXAGON 2 TYPES)
// ============================================================================

export function getBasePolygonXZ(
  condition: BaseConditionType,
  baseEdge: number,
  zCenter: number
): {
  pts: Vec3[];
  highlightEdges: [number, number][];
  labels: string[];
  shape: 'pentagon' | 'hexagon';
  title: string;
  ruleText: string;
  orientationTag: string;
} {
  const isPent = condition.startsWith('pent');
  const R = isPent ? baseEdge / (2 * Math.sin(36 * DEG2RAD)) : baseEdge;
  let degs: number[] = [];
  let highlightEdges: [number, number][] = [];
  let title = '';
  let ruleText = '';
  let orientationTag = '';

  if (condition === 'pent_par_near') {
    degs = [-126, -54, 18, 90, 162];
    highlightEdges = [[0, 1]];
    title = 'Pentagon · Type 1 (∥ VP, Nearer to VP)';
    ruleText = 'One edge parallel to XY (VP), placed closer to VP (away from viewer). Opposite corner points toward viewer.';
    orientationTag = 'Edge a–b ∥ VP (Top / Back)';
  } else if (condition === 'pent_par_away') {
    degs = [54, 126, 198, -90, -18];
    highlightEdges = [[0, 1]];
    title = 'Pentagon · Type 2 (∥ VP, Away from VP)';
    ruleText = 'One edge parallel to XY (VP), placed away from VP (nearer to observer). Opposite corner points toward VP.';
    orientationTag = 'Edge a–b ∥ VP (Bottom / Front)';
  } else if (condition === 'pent_perp_left') {
    degs = [144, 216, 288, 0, 72];
    highlightEdges = [[0, 1]];
    title = 'Pentagon · Type 3 (⊥ VP, Left Side)';
    ruleText = 'One edge perpendicular to XY (VP), positioned on the left side of the viewer. Opposite corner points right.';
    orientationTag = 'Edge a–b ⊥ VP (Left Side)';
  } else if (condition === 'pent_perp_right') {
    degs = [-36, 36, 108, 180, 252];
    highlightEdges = [[0, 1]];
    title = 'Pentagon · Type 4 (⊥ VP, Right Side)';
    ruleText = 'One edge perpendicular to XY (VP), positioned on the right side of the observer. Opposite corner points left.';
    orientationTag = 'Edge a–b ⊥ VP (Right Side)';
  } else if (condition === 'hex_par') {
    degs = [180, 120, 60, 0, -60, -120];
    highlightEdges = [[4, 5], [1, 2]];
    title = 'Hexagon · Type 1 (Two Edges ∥ VP)';
    ruleText = 'Two opposite base edges are parallel to XY (VP) in Top View (flat top & bottom). Width across corners = 2a.';
    orientationTag = 'Edges b–c & e–f ∥ VP';
  } else {
    degs = [-150, 150, 90, 30, -30, -90];
    highlightEdges = [[0, 1], [3, 4]];
    title = 'Hexagon · Type 2 (Two Edges ⊥ VP)';
    ruleText = 'Two opposite base edges are perpendicular to XY (VP) in Top View (vertical left & right edges). Width across flats = √3·a.';
    orientationTag = 'Edges a–b & d–e ⊥ VP';
  }

  const labels = isPent ? ['a', 'b', 'c', 'd', 'e'] : ['a', 'b', 'c', 'd', 'e', 'f'];
  const pts: Vec3[] = degs.map((d) => ({
    x: R * Math.cos(d * DEG2RAD),
    y: 0,
    z: zCenter + R * Math.sin(d * DEG2RAD),
  }));

  return {
    pts,
    highlightEdges,
    labels,
    shape: isPent ? 'pentagon' : 'hexagon',
    title,
    ruleText,
    orientationTag,
  };
}

export interface Module3BaseConditionSolution {
  basePts: Vec3[];
  topPts: Vec3[];
  highlightEdges: [number, number][];
  labels: string[];
  shape: 'pentagon' | 'hexagon';
  title: string;
  ruleText: string;
  orientationTag: string;
  zCenter: number;
  widthX: number;
  depthZ: number;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

export function solveModule3BaseConditions(p: Module3BaseConditionParams): Module3BaseConditionSolution {
  const a = Math.max(18, p.baseEdge);
  const h = Math.max(30, p.axisHeight);
  const zCenter = 38;
  const info = getBasePolygonXZ(p.condition, a, zCenter);
  const topPts = info.pts.map((v) => ({ x: v.x, y: h, z: v.z }));
  const xs = info.pts.map((v) => v.x);
  const zs = info.pts.map((v) => v.z);
  const widthX = Math.max(...xs) - Math.min(...xs);
  const depthZ = Math.max(...zs) - Math.min(...zs);

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: 'Check the Base Condition Wordings in the Question',
      description: info.ruleText,
      formula: info.orientationTag,
    },
    {
      stepNumber: 2,
      title: `Draw the True-Shape ${info.shape === 'pentagon' ? 'Pentagon' : 'Hexagon'} in Top View`,
      description: `Start with the highlighted key edge(s) oriented ${p.condition.includes('par') ? 'parallel' : 'perpendicular'} to X–Y. Construct all ${info.pts.length} sides of length ${round1(a)} mm on HP.`,
      formula: `Side = ${round1(a)} mm · Interior angle = ${info.shape === 'pentagon' ? '108°' : '120°'}`,
    },
    {
      stepNumber: 3,
      title: 'Project Vertical Edges & Axis Up to Front View',
      description: `Project every corner upward to X–Y and extend to height ${round1(h)} mm to locate the rectangular Front View faces. Notice which edges overlap or sit on the far/near side.`,
      formula: `FV Width = ${round1(widthX)} mm · TV Depth = ${round1(depthZ)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: 'Active Type', value: info.title },
    { label: 'Key Edge', value: info.orientationTag },
    { label: 'Base Side / Axis', value: `${round1(a)} mm / ${round1(h)} mm` },
    { label: 'Span (X × Z)', value: `${round1(widthX)} × ${round1(depthZ)} mm` },
  ];

  return {
    basePts: info.pts,
    topPts,
    highlightEdges: info.highlightEdges,
    labels: info.labels,
    shape: info.shape,
    title: info.title,
    ruleText: info.ruleText,
    orientationTag: info.orientationTag,
    zCenter,
    widthX,
    depthZ,
    steps,
    metrics,
  };
}

// ============================================================================
// UNIFIED MODULE 3 AIP SECTION SOLVER (QUESTIONS 2, 3, 4 & 5)
// ============================================================================

export type AIPSectionSolidKind = 'prism' | 'pyramid' | 'cylinder' | 'cone';

export interface Module3AIPSectionSolution {
  solidKind: AIPSectionSolidKind;
  isCircular: boolean;
  baseRadius: number;
  baseEdge: number;
  axisHeight: number;
  cutAngle: number;
  cutHeight: number;
  zCenter: number;
  baseCount: number; // 5, 6, or 24 (for cylinder 3D smoothness)
  topLabels: string[];
  botLabels: string[];
  vertices: Vec3[]; // prism/cyl: [0..N-1] bot, [N..2N-1] top; pyramid: [0..N-1] base, [N] apex
  edges: [number, number][]; // lines shown in FV & TV (12 generators for cylinder)
  displayBaseIndices: number[]; // indices to label in 2D (all for prism/pyr, every 2nd for 24-seg cylinder)
  apexIndex: number | null;
  retainedPolys: Vec3[][];
  removedPolys: Vec3[][];
  cutPoints: CutPointData[];
  sectionPolygon3D: Vec3[];
  planePoint: Vec3;
  planeNormal: Vec3;
  planeU: Vec3;
  trueLengthSpan: number;
  trueWidthSpan: number;
  topChordLength: number;
  baseChordLength: number;
  cutsTopFace: boolean;
  cutsBaseFace: boolean;
  sectionShapeName: string;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
}

function buildAIPSection(opts: {
  solidKind: AIPSectionSolidKind;
  basePts: Vec3[];
  topLabels: string[];
  botLabels: string[];
  axisHeight: number;
  cutAngle: number;
  cutHeight: number;
  zCenter: number;
  baseEdge: number;
  baseRadius: number;
  displayStep?: number;
  questionNote: string;
  orientationLabel: string;
  cutPointFormula: string;
}): Module3AIPSectionSolution {
  const { solidKind, basePts, topLabels, botLabels, axisHeight: h, cutAngle, cutHeight, zCenter, baseEdge, baseRadius } = opts;
  const N = basePts.length;
  const isCircular = solidKind === 'cylinder' || solidKind === 'cone';
  const isPointed = solidKind === 'pyramid' || solidKind === 'cone';
  const displayStep = opts.displayStep ?? 1;
  const displayBaseIndices: number[] = [];
  for (let i = 0; i < N; i += displayStep) displayBaseIndices.push(i);

  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const edges: [number, number][] = [];
  let apexIndex: number | null = null;

  if (isPointed) {
    for (let i = 0; i < N; i++) vertices.push(basePts[i]);
    vertices.push({ x: 0, y: h, z: zCenter });
    apexIndex = N;
    // bottom face (reverse winding for downward normal)
    faces.push(Array.from({ length: N }, (_, i) => N - 1 - i));
    for (let i = 0; i < N; i++) {
      const nxt = (i + 1) % N;
      faces.push([i, nxt, N]);
      if (!isCircular) {
        edges.push([i, nxt]);
        edges.push([i, N]);
      } else if (i % displayStep === 0) {
        edges.push([i, N]);
      }
    }
  } else {
    for (let i = 0; i < N; i++) vertices.push(basePts[i]);
    for (let i = 0; i < N; i++) vertices.push({ x: basePts[i].x, y: h, z: basePts[i].z });
    faces.push(Array.from({ length: N }, (_, i) => N - 1 - i)); // bottom
    faces.push(Array.from({ length: N }, (_, i) => N + i)); // top
    for (let i = 0; i < N; i++) {
      const nxt = (i + 1) % N;
      faces.push([i, nxt, N + nxt, N + i]);
      if (!isCircular) {
        edges.push([i, nxt]);
        edges.push([N + i, N + nxt]);
        edges.push([i, N + i]);
      } else if (i % displayStep === 0) {
        edges.push([i, N + i]);
      }
    }
  }

  const thRad = cutAngle * DEG2RAD;
  const planePoint: Vec3 = { x: 0, y: cutHeight, z: zCenter };
  const planeNormal: Vec3 = { x: -Math.sin(thRad), y: Math.cos(thRad), z: 0 };
  const planeU: Vec3 = { x: Math.cos(thRad), y: Math.sin(thRad), z: 0 };

  const retainedPolys: Vec3[][] = [];
  const removedPolys: Vec3[][] = [];
  const rawCutPts: Vec3[] = [];

  faces.forEach((f) => {
    const poly = f.map((idx) => vertices[idx]);
    const ret = clipPolyHalfSpace(poly, planePoint, planeNormal, -1);
    const rem = clipPolyHalfSpace(poly, planePoint, planeNormal, 1);
    if (ret.length >= 3) {
      retainedPolys.push(ret);
      ret.forEach((pt) => {
        if (Math.abs(dot3(sub3(pt, planePoint), planeNormal)) < 1.5e-2) {
          rawCutPts.push(pt);
        }
      });
    }
    if (rem.length >= 3) removedPolys.push(rem);
  });

  const uniquePts: Vec3[] = [];
  rawCutPts.forEach((pt) => {
    if (!uniquePts.some((u) => Math.hypot(u.x - pt.x, u.y - pt.y, u.z - pt.z) < 0.12)) {
      uniquePts.push(pt);
    }
  });

  const items = uniquePts.map((pt) => {
    const d = sub3(pt, planePoint);
    return { pt, u: dot3(d, planeU), zFromCenter: pt.z - zCenter };
  });
  const avgU = items.reduce((acc, q) => acc + q.u, 0) / Math.max(1, items.length);
  const avgZ = items.reduce((acc, q) => acc + q.zFromCenter, 0) / Math.max(1, items.length);
  items.sort((x, y) => Math.atan2(x.zFromCenter - avgZ, x.u - avgU) - Math.atan2(y.zFromCenter - avgZ, y.u - avgU));

  const cutPoints: CutPointData[] = items.map((q, idx) => ({
    label: String(idx + 1),
    p: q.pt,
    u: q.u,
    zFromCenter: q.zFromCenter,
  }));
  const sectionPolygon3D = cutPoints.map((c) => c.p);

  const minU = items.length ? Math.min(...items.map((q) => q.u)) : 0;
  const maxU = items.length ? Math.max(...items.map((q) => q.u)) : 0;
  const minZ = items.length ? Math.min(...items.map((q) => q.zFromCenter)) : 0;
  const maxZ = items.length ? Math.max(...items.map((q) => q.zFromCenter)) : 0;
  const trueLengthSpan = maxU - minU;
  const trueWidthSpan = maxZ - minZ;

  const topPtsOnCut = cutPoints.filter((cp) => Math.abs(cp.p.y - h) < 0.25);
  const cutsTopFace = !isCircular
    ? solidKind === 'prism' && topPtsOnCut.length >= 2
    : topPtsOnCut.length >= 2;
  let topChordLength = 0;
  if (topPtsOnCut.length >= 2) {
    for (let i = 0; i < topPtsOnCut.length; i++) {
      for (let j = i + 1; j < topPtsOnCut.length; j++) {
        const d = Math.hypot(topPtsOnCut[i].p.x - topPtsOnCut[j].p.x, topPtsOnCut[i].p.z - topPtsOnCut[j].p.z);
        if (d > topChordLength) topChordLength = d;
      }
    }
  }

  const basePtsOnCut = cutPoints.filter((cp) => Math.abs(cp.p.y) < 0.25);
  const cutsBaseFace = basePtsOnCut.length >= 2;
  let baseChordLength = 0;
  if (basePtsOnCut.length >= 2) {
    for (let i = 0; i < basePtsOnCut.length; i++) {
      for (let j = i + 1; j < basePtsOnCut.length; j++) {
        const d = Math.hypot(basePtsOnCut[i].p.x - basePtsOnCut[j].p.x, basePtsOnCut[i].p.z - basePtsOnCut[j].p.z);
        if (d > baseChordLength) baseChordLength = d;
      }
    }
  }

  const shapeNames: Record<number, string> = {
    3: 'Triangle',
    4: 'Quadrilateral',
    5: 'Pentagon',
    6: 'Hexagon',
    7: 'Heptagon',
    8: 'Octagon',
  };
  const sectionShapeName = isCircular
    ? cutsTopFace || cutsBaseFace
      ? 'Semi-Ellipse / Truncated Ellipse'
      : 'Ellipse'
    : shapeNames[cutPoints.length] ?? `${cutPoints.length}-sided polygon`;

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: `Draw Simple Position (${opts.orientationLabel})`,
      description: opts.questionNote,
      formula: isCircular
        ? `Ø = ${round1(baseRadius * 2)} mm, H = ${round1(h)} mm`
        : `Base = ${round1(baseEdge)} mm, H = ${round1(h)} mm`,
    },
    {
      stepNumber: 2,
      title: `Draw AIP Trace VT at θ = ${round1(cutAngle)}° to HP`,
      description: `Mark the cutting plane point on the axis at height y = ${round1(cutHeight)} mm and draw the chain-dot-dot-dash trace VT inclined at ${round1(cutAngle)}° to X–Y.`,
      formula: opts.cutPointFormula,
    },
    {
      stepNumber: 3,
      title: 'Project Sectional Top View (45° Hatched)',
      description: isCircular
        ? `Project each generator cut point from VT downward to the circle in Top View. Hatch the cut region${cutsTopFace ? ` (top face chord ≈ ${round1(topChordLength)} mm; uncut right half stays blank)` : ''}.`
        : `Project all ${cutPoints.length} intersection points from VT down to the Top View edges and connect in sequence. Hatch the ${sectionShapeName.toLowerCase()} cut surface.${cutsBaseFace ? ` Base is cut along a ${round1(baseChordLength)} mm chord.` : cutsTopFace ? ` Top face is cut along a ${round1(topChordLength)} mm chord.` : ''}`,
      formula: `Section Shape: ${sectionShapeName}`,
    },
    {
      stepNumber: 4,
      title: 'Project Auxiliary True Shape on X₁Y₁ ∥ VT',
      description: `Draw X₁Y₁ parallel to VT. Draw perpendicular projectors from every cut point on VT across X₁Y₁, transferring their exact distances from X–Y (from the Top View) to draw the True Shape.`,
      formula: `True Shape ≈ ${round1(trueLengthSpan)} × ${round1(trueWidthSpan)} mm`,
    },
  ];

  const metrics: ComputedMetric[] = [
    { label: isCircular ? 'Diameter / Height' : 'Base / Height', value: isCircular ? `Ø${round1(baseRadius * 2)} mm / ${round1(h)} mm` : `${round1(baseEdge)} mm / ${round1(h)} mm` },
    { label: 'Orientation', value: opts.orientationLabel },
    { label: 'Cut Axis (y) / θ', value: `${round1(cutHeight)} mm / ${round1(cutAngle)}°` },
    { label: 'Section Shape', value: sectionShapeName },
    { label: 'True Shape Span', value: `${round1(trueLengthSpan)} × ${round1(trueWidthSpan)} mm` },
  ];

  return {
    solidKind,
    isCircular,
    baseRadius,
    baseEdge,
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseCount: N,
    topLabels,
    botLabels,
    vertices,
    edges,
    displayBaseIndices,
    apexIndex,
    retainedPolys,
    removedPolys,
    cutPoints,
    sectionPolygon3D,
    planePoint,
    planeNormal,
    planeU,
    trueLengthSpan,
    trueWidthSpan,
    topChordLength,
    baseChordLength,
    cutsTopFace,
    cutsBaseFace,
    sectionShapeName,
    steps,
    metrics,
  };
}

export function solveModule3QA2(p: Module3QA2Params): Module3AIPSectionSolution {
  const a = Math.max(20, p.baseEdge);
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(20, Math.min(68, p.cutAngle));
  const cutHeight = Math.max(12, Math.min(h - 12, p.cutHeight));
  const zCenter = 36;
  const cond: BaseConditionType = p.edgeSide === 'away' ? 'pent_par_away' : 'pent_par_near';
  const base = getBasePolygonXZ(cond, a, zCenter);
  return buildAIPSection({
    solidKind: 'prism',
    basePts: base.pts,
    topLabels: ['a', 'b', 'c', 'd', 'e'],
    botLabels: ['1', '2', '3', '4', '5'],
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: a,
    baseRadius: a / (2 * Math.sin(36 * DEG2RAD)),
    questionNote: `Draw the Top View pentagon of side ${round1(a)} mm with edge a–b parallel to XY (${p.edgeSide === 'away' ? 'away from VP' : 'nearer to VP'}). Project upward to form the ${round1(h)} mm Front View prism.`,
    orientationLabel: `1 Face ∥ VP (${p.edgeSide === 'away' ? 'Front' : 'Back'})`,
    cutPointFormula: `Axis midpoint / cut height y = ${round1(cutHeight)} mm (θ = ${round1(cutAngle)}°)`,
  });
}

export function solveModule3QA3(p: Module3QA3Params): Module3AIPSectionSolution {
  const a = Math.max(18, p.baseEdge);
  const h = Math.max(40, p.axisHeight);
  const cutAngle = Math.max(15, Math.min(65, p.cutAngle));
  const distFromVertex = Math.max(10, Math.min(h - 10, p.distFromVertex));
  const cutHeight = h - distFromVertex;
  const zCenter = 38;
  const base = getBasePolygonXZ('hex_perp', a, zCenter);
  return buildAIPSection({
    solidKind: 'pyramid',
    basePts: base.pts,
    topLabels: ['a', 'b', 'c', 'd', 'e', 'f'],
    botLabels: ['1', '2', '3', '4', '5', '6'],
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: a,
    baseRadius: a,
    questionNote: `Draw the Top View hexagon of side ${round1(a)} mm with two base edges (a–b & d–e) perpendicular to XY. Join all 6 corners to apex o, and project upward to height ${round1(h)} mm.`,
    orientationLabel: '2 Base Edges ⊥ VP',
    cutPointFormula: `y = ${round1(h)} − ${round1(distFromVertex)} = ${round1(cutHeight)} mm from HP`,
  });
}

export function solveModule3QA4(p: Module3QA4Params): Module3AIPSectionSolution {
  const a = Math.max(18, p.baseEdge);
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(15, Math.min(65, p.cutAngle));
  const distFromBase = Math.max(8, Math.min(h - 15, p.distFromBase));
  const zCenter = 36;
  const base = getBasePolygonXZ('hex_par', a, zCenter);
  return buildAIPSection({
    solidKind: 'pyramid',
    basePts: base.pts,
    topLabels: ['a', 'b', 'c', 'd', 'e', 'f'],
    botLabels: ['1', '2', '3', '4', '5', '6'],
    axisHeight: h,
    cutAngle,
    cutHeight: distFromBase,
    zCenter,
    baseEdge: a,
    baseRadius: a,
    questionNote: `Draw the Top View hexagon of side ${round1(a)} mm with two base edges (b–c & e–f) parallel to XY. Join all 6 corners to apex o, and project upward to height ${round1(h)} mm.`,
    orientationLabel: '2 Base Edges ∥ VP',
    cutPointFormula: `y = ${round1(distFromBase)} mm above base (θ = ${round1(cutAngle)}°)`,
  });
}

export function solveModule3QA5(p: Module3QA5Params): Module3AIPSectionSolution {
  const d = Math.max(36, p.diameter);
  const r = d * 0.5;
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(25, Math.min(72, p.cutAngle));
  const distBelowTop = Math.max(0, Math.min(h - 20, p.distBelowTop));
  const cutHeight = h - distBelowTop;
  const zCenter = 40;
  const N = 24;
  const basePts: Vec3[] = [];
  const topLabels: string[] = [];
  const botLabels: string[] = [];
  const alpha = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'];
  for (let i = 0; i < N; i++) {
    const ang = (180 - (i * 360) / N) * DEG2RAD;
    basePts.push({ x: r * Math.cos(ang), y: 0, z: zCenter + r * Math.sin(ang) });
    const isMajor = i % 2 === 0;
    topLabels.push(isMajor ? alpha[i / 2] : '');
    botLabels.push(isMajor ? String(i / 2 + 1) : '');
  }
  return buildAIPSection({
    solidKind: 'cylinder',
    basePts,
    topLabels,
    botLabels,
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: 0,
    baseRadius: r,
    displayStep: 2,
    questionNote: `Draw the Top View circle of Ø${round1(d)} mm (R = ${round1(r)} mm) divided into 12 equal parts (1–12 / a–l). Project upward to form the ${round1(h)} mm cylinder Front View.`,
    orientationLabel: 'Axis ⊥ HP (12 Generators)',
    cutPointFormula:
      distBelowTop === 0
        ? `Top end of axis: y = ${round1(h)} mm (θ = ${round1(cutAngle)}°)`
        : `y = ${round1(h)} − ${round1(distBelowTop)} = ${round1(cutHeight)} mm`,
  });
}

// ============================================================================
// UNIFIED MODULE 3 DEVELOPMENT OF SURFACES SOLVER (QUESTIONS 6–11)
// ============================================================================

export interface Module3DevSolution extends Module3AIPSectionSolution {
  devMethod: 'parallel' | 'radial';
  devTitle: string;
  stretchOutWidth: number; // perimeter for parallel
  slantLength: number; // true slant L for radial
  sectorAngleDeg: number; // total sector θ for radial
  numDivisions: number; // 4,5,6 for prisms/pyr, 12 for cyl, 8 for cone
  partAngleDeg: number; // θ / numDivisions for radial
  // Full reference panels in local 2D dev coords
  fullDevPanels2D: Vec2[][];
  // Clipped retained panels in local 2D dev coords (exact barycentric / linear!)
  retainedDevPanels2D: Vec2[][];
  // Cut contour segments in local 2D dev coords (edges lying on the cutting plane)
  cutDevSegments2D: [Vec2, Vec2][];
  // Labeled seam / generator stations along the stretch-out or sector
  devStations: { label: string; basePt: Vec2; topPt: Vec2; cutHeightOrSlant: number | null }[];
  formulaNote: string;
}

function buildDevSolution(opts: {
  devMethod: 'parallel' | 'radial';
  devTitle: string;
  solidKind: AIPSectionSolidKind;
  basePts: Vec3[];
  topLabels: string[];
  botLabels: string[];
  axisHeight: number;
  cutAngle: number;
  cutHeight: number;
  zCenter: number;
  baseEdge: number;
  baseRadius: number;
  numDivisions: number;
  displayStep?: number;
  questionNote: string;
  orientationLabel: string;
  cutPointFormula: string;
  formulaNote?: string;
}): Module3DevSolution {
  const baseSol = buildAIPSection(opts);
  const { solidKind, basePts, axisHeight: h, zCenter, baseRadius, baseEdge, planePoint, planeNormal } = baseSol.isCircular
    ? { ...baseSol, solidKind: opts.solidKind, basePts: opts.basePts, axisHeight: opts.axisHeight, zCenter: opts.zCenter, baseRadius: opts.baseRadius, baseEdge: opts.baseEdge }
    : { ...baseSol, solidKind: opts.solidKind, basePts: opts.basePts, axisHeight: opts.axisHeight, zCenter: opts.zCenter, baseRadius: opts.baseRadius, baseEdge: opts.baseEdge };

  const N = basePts.length;
  const displayStep = opts.displayStep ?? 1;
  const isRadial = opts.devMethod === 'radial';
  const fullDevPanels2D: Vec2[][] = [];
  const retainedDevPanels2D: Vec2[][] = [];
  const cutDevSegments2D: [Vec2, Vec2][] = [];
  const devStations: { label: string; basePt: Vec2; topPt: Vec2; cutHeightOrSlant: number | null }[] = [];

  let stretchOutWidth = 0;
  let slantLength = h;
  let sectorAngleDeg = 0;
  let partAngleDeg = 0;

  const isOnCut = (v: Vec3) => Math.abs(dot3(sub3(v, planePoint), planeNormal)) < 0.15;

  if (!isRadial) {
    // Parallel-line stretch-out (prisms & cylinder)
    const segW = opts.solidKind === 'cylinder' ? (2 * Math.PI * baseRadius) / N : baseEdge;
    stretchOutWidth = segW * N;

    for (let i = 0; i < N; i++) {
      const nxt = (i + 1) % N;
      const b0 = basePts[i];
      const b1 = basePts[nxt];
      const t0: Vec3 = { x: b0.x, y: h, z: b0.z };
      const t1: Vec3 = { x: b1.x, y: h, z: b1.z };
      const s0 = i * segW;
      const s1 = (i + 1) * segW;

      fullDevPanels2D.push([
        { x: s0, y: 0 },
        { x: s1, y: 0 },
        { x: s1, y: h },
        { x: s0, y: h },
      ]);

      const quad3 = [b0, b1, t1, t0];
      const clipped = clipPolyHalfSpace(quad3, planePoint, planeNormal, -1);
      const mapPt = (v: Vec3): Vec2 => {
        const dx = b1.x - b0.x;
        const dz = b1.z - b0.z;
        const len2 = Math.max(1e-8, dx * dx + dz * dz);
        const u = Math.max(0, Math.min(1, ((v.x - b0.x) * dx + (v.z - b0.z) * dz) / len2));
        return { x: s0 + u * segW, y: v.y };
      };
      if (clipped.length >= 3) {
        retainedDevPanels2D.push(clipped.map(mapPt));
        for (let k = 0; k < clipped.length; k++) {
          const va = clipped[k];
          const vb = clipped[(k + 1) % clipped.length];
          if (isOnCut(va) && isOnCut(vb)) {
            cutDevSegments2D.push([mapPt(va), mapPt(vb)]);
          }
        }
      }

      if (i % displayStep === 0) {
        // Vertical edge intersection with cutting plane
        const num = -dot3(sub3(b0, planePoint), planeNormal);
        const cutY = Math.abs(planeNormal.y) > 1e-6 ? num / planeNormal.y : -1;
        const inRange = cutY >= -0.05 && cutY <= h + 0.05;
        const lbl = opts.botLabels[i] || String(i / displayStep + 1);
        devStations.push({
          label: lbl,
          basePt: { x: s0, y: 0 },
          topPt: { x: s0, y: h },
          cutHeightOrSlant: inRange ? Math.max(0, Math.min(h, cutY)) : null,
        });
      }
    }
    // Closing seam station (repeat first label)
    const firstCutNum = -dot3(sub3(basePts[0], planePoint), planeNormal);
    const firstCutY = Math.abs(planeNormal.y) > 1e-6 ? firstCutNum / planeNormal.y : -1;
    devStations.push({
      label: opts.botLabels[0] || '1',
      basePt: { x: stretchOutWidth, y: 0 },
      topPt: { x: stretchOutWidth, y: h },
      cutHeightOrSlant: firstCutY >= -0.05 && firstCutY <= h + 0.05 ? Math.max(0, Math.min(h, firstCutY)) : null,
    });
  } else {
    // Radial-line development (hexagonal pyramid & cone)
    slantLength = Math.hypot(baseRadius, h);
    const apex3: Vec3 = { x: 0, y: h, z: zCenter };
    const panelAng =
      opts.solidKind === 'cone'
        ? (2 * Math.PI * (baseRadius / slantLength)) / N
        : 2 * Math.asin(Math.min(0.999, (baseEdge * 0.5) / slantLength));
    const totalAng = panelAng * N;
    sectorAngleDeg = totalAng * RAD2DEG;
    partAngleDeg = sectorAngleDeg / opts.numDivisions;

    // Fan centered symmetrically downward from O = (0, 0) (in SVG y-down coords, +y = down)
    const angAt = (idx: number) => Math.PI / 2 - totalAng * 0.5 + idx * panelAng;
    const radialPt = (idx: number, len = slantLength): Vec2 => {
      const a = angAt(idx);
      return { x: len * Math.cos(a), y: len * Math.sin(a) };
    };

    const solveBary = (v: Vec3, p0: Vec3, p1: Vec3, p2: Vec3): [number, number, number] => {
      // Closest barycentric coordinates in 3D triangle (p0, p1, p2)
      const v0 = sub3(p1, p0);
      const v1 = sub3(p2, p0);
      const v2 = sub3(v, p0);
      const d00 = dot3(v0, v0);
      const d01 = dot3(v0, v1);
      const d11 = dot3(v1, v1);
      const d20 = dot3(v2, v0);
      const d21 = dot3(v2, v1);
      const denom = d00 * d11 - d01 * d01;
      if (Math.abs(denom) < 1e-9) return [1, 0, 0];
      const w1 = (d11 * d20 - d01 * d21) / denom;
      const w2 = (d00 * d21 - d01 * d20) / denom;
      const w0 = 1 - w1 - w2;
      return [w0, w1, w2];
    };

    for (let i = 0; i < N; i++) {
      const nxt = (i + 1) % N;
      const b0 = basePts[i];
      const b1 = basePts[nxt];
      const P0 = radialPt(i);
      const P1 = radialPt(i + 1);
      const O: Vec2 = { x: 0, y: 0 };

      fullDevPanels2D.push([O, P0, P1]);

      const clipped = clipPolyHalfSpace([b0, b1, apex3], planePoint, planeNormal, -1);
      const mapTri = (v: Vec3): Vec2 => {
        const [w0, w1, w2] = solveBary(v, b0, b1, apex3);
        return {
          x: w0 * P0.x + w1 * P1.x + w2 * O.x,
          y: w0 * P0.y + w1 * P1.y + w2 * O.y,
        };
      };
      if (clipped.length >= 3) {
        retainedDevPanels2D.push(clipped.map(mapTri));
        for (let k = 0; k < clipped.length; k++) {
          const va = clipped[k];
          const vb = clipped[(k + 1) % clipped.length];
          if (isOnCut(va) && isOnCut(vb)) {
            cutDevSegments2D.push([mapTri(va), mapTri(vb)]);
          }
        }
      }

      if (i % displayStep === 0) {
        const dApex = dot3(sub3(apex3, planePoint), planeNormal);
        const dBase = dot3(sub3(b0, planePoint), planeNormal);
        let cutSlant: number | null = null;
        if (dApex > 0 && dBase <= 0.05) {
          const t = dApex / Math.max(1e-8, dApex - dBase);
          cutSlant = t * slantLength;
        }
        devStations.push({
          label: opts.topLabels[i] || opts.botLabels[i] || String(i / displayStep + 1),
          basePt: P0,
          topPt: O,
          cutHeightOrSlant: cutSlant,
        });
      }
    }
    // Closing seam station
    const dApex0 = dot3(sub3(apex3, planePoint), planeNormal);
    const dBase0 = dot3(sub3(basePts[0], planePoint), planeNormal);
    let cutSlant0: number | null = null;
    if (dApex0 > 0 && dBase0 <= 0.05) {
      cutSlant0 = (dApex0 / Math.max(1e-8, dApex0 - dBase0)) * slantLength;
    }
    devStations.push({
      label: opts.topLabels[0] || opts.botLabels[0] || '1',
      basePt: radialPt(N),
      topPt: { x: 0, y: 0 },
      cutHeightOrSlant: cutSlant0,
    });
  }

  const formulaNote =
    opts.formulaNote ??
    (isRadial
      ? `L = √(R² + A²) = ${round1(slantLength)} mm · Sector θ = ${round1(sectorAngleDeg)}° (${opts.numDivisions} parts × ${round1(partAngleDeg)}°)`
      : `Stretch-out = ${round1(stretchOutWidth)} mm (${opts.numDivisions} equal parts)`);

  const steps: ConstructionStep[] = [
    {
      stepNumber: 1,
      title: `Draw Simple Position & AIP Trace (${opts.orientationLabel})`,
      description: opts.questionNote,
      formula: opts.cutPointFormula,
    },
    {
      stepNumber: 2,
      title: 'Project Sectional Top View',
      description: `Drop vertical projectors from the cutting plane intersection points on VT downward to the Top View edges/generators and hatch the cut region.`,
      formula: `Cut shape: ${baseSol.sectionShapeName}`,
    },
    {
      stepNumber: 3,
      title: isRadial
        ? `Compute True Slant L & Sector Angle θ`
        : `Lay Out Parallel-Line Stretch-Out (${round1(stretchOutWidth)} mm)`,
      description: isRadial
        ? `Compute the true slant length L = √(R² + A²) = ${round1(slantLength)} mm and draw the radial sector of ${opts.numDivisions} equal parts spanning ${round1(sectorAngleDeg)}°.`
        : `Project horizontal lines from the base and top of Front View across the stretch-out rectangle of width ${round1(stretchOutWidth)} mm, divided into ${opts.numDivisions} equal panels.`,
      formula: formulaNote,
    },
    {
      stepNumber: 4,
      title: isRadial
        ? 'Transfer True Lengths & Join Truncated Curve'
        : 'Transfer Edge Heights & Complete Truncated Development',
      description: isRadial
        ? 'Transfer each cut point radially from the apex O at its exact true length (using true-length projection in FV) and join the contour in sequence.'
        : 'Project each cut point horizontally from VT in Front View onto its matching vertical edge line in the development, then join cleanly.',
      formula: `Retained panels: ${retainedDevPanels2D.length}`,
    },
  ];

  const metrics: ComputedMetric[] = isRadial
    ? [
        { label: opts.solidKind === 'cone' ? 'Base Ø / Axis (A)' : 'Base / Axis (A)', value: opts.solidKind === 'cone' ? `Ø${round1(baseRadius * 2)} / ${round1(h)} mm` : `${round1(baseEdge)} / ${round1(h)} mm` },
        { label: 'True Slant (L)', value: `${round1(slantLength)} mm` },
        { label: 'Sector Angle (θ)', value: `${round1(sectorAngleDeg)}° (${opts.numDivisions} × ${round1(partAngleDeg)}°)` },
        { label: 'Cut (y / θ_cut)', value: `${round1(opts.cutHeight)} mm / ${round1(opts.cutAngle)}°` },
      ]
    : [
        { label: opts.solidKind === 'cylinder' ? 'Diameter / Height' : 'Base / Height', value: opts.solidKind === 'cylinder' ? `Ø${round1(baseRadius * 2)} / ${round1(h)} mm` : `${round1(baseEdge)} / ${round1(h)} mm` },
        { label: 'Stretch-Out Width', value: `${round1(stretchOutWidth)} mm` },
        { label: 'Divisions', value: `${opts.numDivisions} equal parts` },
        { label: 'Cut (y / θ_cut)', value: `${round1(opts.cutHeight)} mm / ${round1(opts.cutAngle)}°` },
      ];

  return {
    ...baseSol,
    steps,
    metrics,
    devMethod: opts.devMethod,
    devTitle: opts.devTitle,
    stretchOutWidth,
    slantLength,
    sectorAngleDeg,
    numDivisions: opts.numDivisions,
    partAngleDeg,
    fullDevPanels2D,
    retainedDevPanels2D,
    cutDevSegments2D,
    devStations,
    formulaNote,
  };
}

export function solveModule3QA6(p: Module3DevParams): Module3DevSolution {
  const a = Math.max(20, p.size);
  const s = a * 0.5;
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(15, Math.min(65, p.cutAngle));
  const cutHeight = Math.max(12, Math.min(h - 12, p.cutHeight));
  const zCenter = 36;
  const basePts: Vec3[] = [
    { x: -s, y: 0, z: zCenter + s },
    { x: s, y: 0, z: zCenter + s },
    { x: s, y: 0, z: zCenter - s },
    { x: -s, y: 0, z: zCenter - s },
  ];
  return buildDevSolution({
    devMethod: 'parallel',
    devTitle: 'Development of Square Prism (Lateral Surfaces)',
    solidKind: 'prism',
    basePts,
    topLabels: ['a', 'b', 'c', 'd'],
    botLabels: ['1', '2', '3', '4'],
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: a,
    baseRadius: s * Math.SQRT2,
    numDivisions: 4,
    questionNote: `Draw the ${round1(a)} mm square prism resting on HP (faces ∥ & ⊥ VP) and project the ${round1(h)} mm Front View.`,
    orientationLabel: 'Faces ∥ & ⊥ VP',
    cutPointFormula: `Axis midpoint y = ${round1(cutHeight)} mm · θ = ${round1(cutAngle)}°`,
  });
}

export function solveModule3QA7(p: Module3DevParams): Module3DevSolution {
  const a = Math.max(18, p.size);
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(15, Math.min(65, p.cutAngle));
  const cutHeight = Math.max(12, Math.min(h - 12, p.cutHeight));
  const zCenter = 36;
  const base = getBasePolygonXZ('pent_par_near', a, zCenter);
  return buildDevSolution({
    devMethod: 'parallel',
    devTitle: 'Development of Truncated Pentagonal Prism',
    solidKind: 'prism',
    basePts: base.pts,
    topLabels: ['a', 'b', 'c', 'd', 'e'],
    botLabels: ['1', '2', '3', '4', '5'],
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: a,
    baseRadius: a / (2 * Math.sin(36 * DEG2RAD)),
    numDivisions: 5,
    questionNote: `Draw the ${round1(a)} mm pentagon with edge a–b parallel & nearer to VP (away from viewer). Project upward to height ${round1(h)} mm.`,
    orientationLabel: '1 Face ∥ VP (Nearer VP)',
    cutPointFormula: `Midpoint y = ${round1(cutHeight)} mm · θ = ${round1(cutAngle)}° (inclined right)`,
  });
}

export function solveModule3QA8(p: Module3DevParams): Module3DevSolution {
  const a = Math.max(18, p.size);
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(15, Math.min(60, p.cutAngle));
  const cutHeight = Math.max(10, Math.min(h - 12, p.cutHeight));
  const zCenter = 36;
  const base = getBasePolygonXZ('hex_par', a, zCenter);
  return buildDevSolution({
    devMethod: 'parallel',
    devTitle: 'Development of Truncated Hexagonal Prism',
    solidKind: 'prism',
    basePts: base.pts,
    topLabels: ['a', 'b', 'c', 'd', 'e', 'f'],
    botLabels: ['1', '2', '3', '4', '5', '6'],
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: a,
    baseRadius: a,
    numDivisions: 6,
    questionNote: `Draw the ${round1(a)} mm hexagon with 2 base edges parallel to VP (b–c & e–f). Project upward to height ${round1(h)} mm.`,
    orientationLabel: '2 Base Edges ∥ VP',
    cutPointFormula: `50 mm from top → y = ${round1(cutHeight)} mm · θ = ${round1(cutAngle)}°`,
  });
}

export function solveModule3QA9(p: Module3DevParams): Module3DevSolution {
  const d = Math.max(30, p.size);
  const r = d * 0.5;
  const h = Math.max(45, p.axisHeight);
  const cutAngle = Math.max(15, Math.min(65, p.cutAngle));
  const cutHeight = Math.max(12, Math.min(h - 12, p.cutHeight));
  const zCenter = 36;
  const N = 24;
  const basePts: Vec3[] = [];
  const topLabels: string[] = [];
  const botLabels: string[] = [];
  const alpha = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'];
  for (let i = 0; i < N; i++) {
    const ang = (180 - (i * 360) / N) * DEG2RAD;
    basePts.push({ x: r * Math.cos(ang), y: 0, z: zCenter + r * Math.sin(ang) });
    topLabels.push(i % 2 === 0 ? alpha[i / 2] : '');
    botLabels.push(i % 2 === 0 ? String(i / 2 + 1) : '');
  }
  return buildDevSolution({
    devMethod: 'parallel',
    devTitle: 'Development of Truncated Cylinder (12 Divisions)',
    solidKind: 'cylinder',
    basePts,
    topLabels,
    botLabels,
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: 0,
    baseRadius: r,
    numDivisions: 12,
    displayStep: 2,
    questionNote: `Draw Ø${round1(d)} mm circle divided into 12 equal parts (1–12). Unroll circumference πD = ${round1(Math.PI * d)} mm into 12 panels of ${round1((Math.PI * d) / 12)} mm each.`,
    orientationLabel: 'Axis ⊥ HP (12 Parts)',
    cutPointFormula: `25 mm from top → y = ${round1(cutHeight)} mm · θ = ${round1(cutAngle)}°`,
  });
}

export function solveModule3QA10(p: Module3DevParams): Module3DevSolution {
  const a = Math.max(18, p.size);
  const h = Math.max(40, p.axisHeight);
  const cutAngle = Math.max(20, Math.min(72, p.cutAngle));
  const cutHeight = Math.max(10, Math.min(h - 10, p.cutHeight));
  const zCenter = 38;
  const base = getBasePolygonXZ('hex_perp', a, zCenter);
  const L = Math.hypot(a, h);
  return buildDevSolution({
    devMethod: 'radial',
    devTitle: 'Development of Hexagonal Pyramid (Radial-Line)',
    solidKind: 'pyramid',
    basePts: base.pts,
    topLabels: ['a', 'b', 'c', 'd', 'e', 'f'],
    botLabels: ['1', '2', '3', '4', '5', '6'],
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: a,
    baseRadius: a,
    numDivisions: 6,
    questionNote: `Draw ${round1(a)} mm hexagon with edge a–b ⊥ VP on left side. Slant length L = √(${round1(a)}² + ${round1(h)}²) = ${round1(L)} mm.`,
    orientationLabel: 'Edge a–b ⊥ VP (Left)',
    cutPointFormula: `Bisecting axis y = ${round1(cutHeight)} mm · θ = ${round1(cutAngle)}°`,
  });
}

export function solveModule3QA11(p: Module3DevParams): Module3DevSolution {
  const d = Math.max(30, p.size);
  const r = d * 0.5;
  const h = Math.max(40, p.axisHeight);
  const cutAngle = Math.max(20, Math.min(70, p.cutAngle));
  const cutHeight = Math.max(8, Math.min(h - 12, p.cutHeight));
  const zCenter = 38;
  const N = 24;
  const basePts: Vec3[] = [];
  const topLabels: string[] = [];
  const botLabels: string[] = [];
  for (let i = 0; i < N; i++) {
    const ang = (180 - (i * 360) / N) * DEG2RAD;
    basePts.push({ x: r * Math.cos(ang), y: 0, z: zCenter + r * Math.sin(ang) });
    const isMajor = i % 3 === 0;
    const lbl = isMajor ? String(i / 3 + 1) : '';
    topLabels.push(lbl);
    botLabels.push(lbl);
  }
  const L = Math.hypot(r, h);
  const thetaDeg = 360 * (r / L);
  const partDeg = thetaDeg / 8;
  return buildDevSolution({
    devMethod: 'radial',
    devTitle: 'Development of Truncated Cone (8 Parts)',
    solidKind: 'cone',
    basePts,
    topLabels,
    botLabels,
    axisHeight: h,
    cutAngle,
    cutHeight,
    zCenter,
    baseEdge: 0,
    baseRadius: r,
    numDivisions: 8,
    displayStep: 3,
    questionNote: `Draw Ø${round1(d)} mm circle divided into 8 equal parts (1–8). Calculate L = √(R² + A²) = ${round1(L)} mm and sector θ = 360° × (R/L) = ${round1(thetaDeg)}°.`,
    orientationLabel: 'Axis ⊥ HP (8 Generators)',
    cutPointFormula: `${round1(cutHeight)} mm from base · θ_cut = ${round1(cutAngle)}°`,
    formulaNote: `L² = R² + A² = ${round1(r)}² + ${round1(h)}² → L = ${round1(L)} mm · θ = 360×(${round1(r)}/${round1(L)}) = ${round1(thetaDeg)}° (≈138°), ÷8 ≈ ${round1(partDeg)}° (≈17°/part)`,
  });
}

export function getActiveSolutionSummary(state: EGSimulationState): {
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
} {
  if (state.activeSimId === 'm1_c1_planes') return solveConcept1(state.c1);
  if (state.activeSimId === 'm1_c2_line_q1') return solveModule1Line(state.m1);
  if (state.activeSimId === 'm1_c3_trapezoid_rules') return solveConcept3(state.c3);
  if (state.activeSimId === 'm1_qa1_line_traces') return solveModule1QA1(state.m1qa1);
  if (state.activeSimId === 'm1_qa2_line_traces') return solveModule1QA1(state.m1qa2);
  if (state.activeSimId === 'm1_qa3_line_views') return solveModule1QA3(state.m1qa3);
  if (state.activeSimId === 'm1_qa4_line_mn') return solveModule1QA4(state.m1qa4);
  if (state.activeSimId === 'm1_qa5_trapezoid') return solveModule1QA5(state.m1qa5);
  if (state.activeSimId === 'm1_qa6_trapezoid_cross') return solveModule1QA6(state.m1qa6);
  if (state.activeSimId === 'm1_qa7_trapezoid_both') return solveModule1QA7(state.m1qa7);
  if (state.activeSimId === 'm1_qa8_trapezoid_vt') return solveModule1QA8(state.m1qa8);
  if (state.activeSimId === 'm1_qa9_trapezoid_onhp') return solveModule1QA9(state.m1qa9);
  if (state.activeSimId === 'm2_c1_axis_rules') return solveModule2AxisRules(state.m2c1);
  if (state.activeSimId === 'm2_qa1_sq_pyramid') return solveModule2QA1(state.m2qa1);
  if (state.activeSimId === 'm2_qa2_pent_pyramid') return solveModule2QA2(state.m2qa2);
  if (state.activeSimId === 'm2_qa3_cone') return solveModule2QA3(state.m2qa3);
  if (state.activeSimId === 'm2_qa4_pent_axis') return solveModule2QA4(state.m2qa4);
  if (state.activeSimId === 'm2_qa5_pent_prism') return solveModule2QA5(state.m2qa5);
  if (state.activeSimId === 'm2_qa6_hex_prism') return solveModule2QA6(state.m2qa6);
  if (state.activeSimId === 'm2_qa7_cylinder') return solveModule2QA7(state.m2qa7);
  if (state.activeSimId === 'm2_qa8_rect_prism_vp') return solveModule2QA8(state.m2qa8);
  if (state.activeSimId === 'm3_c1_cutting_planes') return solveModule3CuttingPlanes(state.m3c1);
  if (state.activeSimId === 'm3_c2_base_conditions') return solveModule3BaseConditions(state.m3c2);
  if (state.activeSimId === 'm3_qa1_sq_prism_sec') return solveModule3QA1(state.m3qa1);
  if (state.activeSimId === 'm3_qa2_pent_prism_sec') return solveModule3QA2(state.m3qa2);
  if (state.activeSimId === 'm3_qa3_hex_pyramid_sec') return solveModule3QA3(state.m3qa3);
  if (state.activeSimId === 'm3_qa4_hex_pyramid_sec_par') return solveModule3QA4(state.m3qa4);
  if (state.activeSimId === 'm3_qa5_cylinder_sec') return solveModule3QA5(state.m3qa5);
  if (state.activeSimId === 'm3_qa6_sq_prism_dev') return solveModule3QA6(state.m3qa6);
  if (state.activeSimId === 'm3_qa7_pent_prism_dev') return solveModule3QA7(state.m3qa7);
  if (state.activeSimId === 'm3_qa8_hex_prism_dev') return solveModule3QA8(state.m3qa8);
  if (state.activeSimId === 'm3_qa9_cyl_dev') return solveModule3QA9(state.m3qa9);
  if (state.activeSimId === 'm3_qa10_hex_pyr_dev') return solveModule3QA10(state.m3qa10);
  if (state.activeSimId === 'm3_qa11_cone_dev') return solveModule3QA11(state.m3qa11);
  if (state.activeSimId === 'm4_c1_isometric_concept') return solveModule4Concept1(state.m4c1);
  if (state.activeSimId === 'm4_qa1_pent_prism_iso') return solveModule4QA1(state.m4qa1);
  if (state.activeSimId === 'm4_qa2_sphere_sq_plate') return solveModule4QA2(state.m4qa2);
  if (state.activeSimId === 'm4_qa3_sphere_frustum_cone') return solveModule4QA3(state.m4qa3);
  if (state.activeSimId === 'm4_qa4_hemi_hex_frustum') return solveModule4QA4(state.m4qa4);
  if (state.activeSimId === 'm4_qa5_sq_pyr_hex_slab') return solveModule4QA5(state.m4qa5);
  return solveModule4QA6(state.m4qa6);
}
