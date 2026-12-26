export type ModuleId = 'module1' | 'module2' | 'module3' | 'module4';

export type SimulationKind = 'concept' | 'qa';

export type SimulationId =
  | 'm1_c1_planes'
  | 'm1_c2_line_q1'
  | 'm1_c3_trapezoid_rules'
  | 'm1_qa1_line_traces'
  | 'm1_qa2_line_traces'
  | 'm1_qa3_line_views'
  | 'm1_qa4_line_mn'
  | 'm1_qa5_trapezoid'
  | 'm1_qa6_trapezoid_cross'
  | 'm1_qa7_trapezoid_both'
  | 'm1_qa8_trapezoid_vt'
  | 'm1_qa9_trapezoid_onhp'
  | 'm2_c1_axis_rules'
  | 'm2_qa1_sq_pyramid'
  | 'm2_qa2_pent_pyramid'
  | 'm2_qa3_cone'
  | 'm2_qa4_pent_axis'
  | 'm2_qa5_pent_prism'
  | 'm2_qa6_hex_prism'
  | 'm2_qa7_cylinder'
  | 'm2_qa8_rect_prism_vp'
  | 'm3_c1_cutting_planes'
  | 'm3_c2_base_conditions'
  | 'm3_qa1_sq_prism_sec'
  | 'm3_qa2_pent_prism_sec'
  | 'm3_qa3_hex_pyramid_sec'
  | 'm3_qa4_hex_pyramid_sec_par'
  | 'm3_qa5_cylinder_sec'
  | 'm3_qa6_sq_prism_dev'
  | 'm3_qa7_pent_prism_dev'
  | 'm3_qa8_hex_prism_dev'
  | 'm3_qa9_cyl_dev'
  | 'm3_qa10_hex_pyr_dev'
  | 'm3_qa11_cone_dev'
  | 'm4_c1_isometric_concept'
  | 'm4_qa1_pent_prism_iso'
  | 'm4_qa2_sphere_sq_plate'
  | 'm4_qa3_sphere_frustum_cone'
  | 'm4_qa4_hemi_hex_frustum'
  | 'm4_qa5_sq_pyr_hex_slab'
  | 'm4_qa6_tri_prism_disc';

export type ProjectionMode = 'perspective' | 'orthographic';

export type RightPanelTab = 'sheet' | 'notes' | 'params';

export type SolidShape =
  | 'square_prism'
  | 'pentagonal_prism'
  | 'hexagonal_prism'
  | 'square_pyramid'
  | 'pentagonal_pyramid'
  | 'hexagonal_pyramid'
  | 'cylinder'
  | 'cone'
  | 'square_lamina';

export type Module4BlockType = 'frustum_on_slab' | 'stepped_bracket' | 'cylinder_on_prism';

export interface Concept1Params {
  quadrantFocus: 'all' | 1 | 2 | 3 | 4;
  unfoldAngle: number; // 0° (perpendicular) to 90° (HP rotated clockwise onto VP)
  showSamplePoint: boolean;
  sampleHeightHP: number; // mm from HP
  sampleDistVP: number; // mm from VP
}

export interface Module1LineParams {
  trueLength: number; // TL = a'b1' = ab2 (mm)
  theta: number; // deg inclination to HP
  phi: number; // deg inclination to VP
  hA: number; // mm above HP
  dA: number; // mm in front of VP
  showLociAndArcs: boolean;
  showEndProjectorDist: boolean;
}

export interface Concept3Params {
  hA: number; // mm above HP
  hB: number; // mm above HP
  dA: number; // mm in front of VP (0 = A on VP)
  dB: number; // mm in front of VP (0 = B on VP)
  a0b0: number; // distance between end projectors (mm)
  showHPData: boolean;
  showVPData: boolean;
}

export interface Module1QA1Params {
  trueLength: number; // mm
  hA: number; // mm above HP
  dA: number; // mm in front of VP
  hB: number; // mm above HP
  dB: number; // mm in front of VP
  showTraces: boolean;
  showLoci: boolean;
}

export interface Module1QA3Params {
  trueLength: number; // TL = a'b1' = ab2 (mm)
  tvLength: number; // TVL = ab = ab1 (mm)
  fvLength: number; // FVL = a'b' = a'b2' (mm)
  hA: number; // mm above HP (0 = on HP)
  dA: number; // mm in front of VP
  showTraces: boolean;
  showLoci: boolean;
}

export interface Module1QA4Params {
  m0n0: number; // distance between end projectors (mm)
  fvLength: number; // FVL = m'n' = m'n2' (mm)
  hM: number; // mm above HP
  dM: number; // mm in front of VP
  dN: number; // mm in front of VP
  showLoci: boolean;
}

export interface Module1QA5Params {
  tvLength: number; // TVL = ab (mm)
  beta: number; // deg inclination of TVL to XY
  alpha: number; // deg inclination of FVL to XY
  hA: number; // mm above HP
  dA: number; // mm in front of VP
  showTraces: boolean;
  showTrapAux: boolean;
}

export interface Module1QA6Params {
  hA: number; // mm above HP
  dA: number; // mm in front of VP (+Z)
  hB: number; // mm above HP
  dBBehind: number; // mm behind VP (positive magnitude, plotted as -Z)
  a0b0: number; // distance between end projectors (mm)
  showTraces: boolean;
  showTrapAux: boolean;
}

export interface Module1QA7Params {
  hA: number; // mm above HP (Q1, +Y)
  dA: number; // mm in front of VP (Q1, +Z)
  hBBelow: number; // mm below HP (Q3, positive magnitude plotted as -Y)
  dBBehind: number; // mm behind VP (Q3, positive magnitude plotted as -Z)
  a0b0: number; // distance between end projectors (mm)
  showTraces: boolean;
  showTrapAux: boolean;
}

export interface Module1QA8Params {
  hA: number; // mm above HP
  hB: number; // mm above HP
  fvLength: number; // FVL = a'b' (mm)
  vtAboveHP: number; // VT height above HP (mm)
  phi: number; // true inclination to VP (deg)
  showTraces: boolean;
  showTrapAux: boolean;
}

export interface Module1QA9Params {
  fvLength: number; // FVL = a'b' (mm)
  alpha: number; // FV inclination to XY (deg)
  vtAboveHP: number; // VT height above HP (mm)
  phi: number; // true inclination to VP (deg)
  showTraces: boolean;
  showTrapAux: boolean;
}

export interface Module2AxisRuleParams {
  axisPerpTo: 'HP' | 'VP';
  solid: 'hexagonal_prism' | 'pentagonal_pyramid' | 'square_prism' | 'cylinder' | 'cone';
  baseSide: number;
  axisHeight: number;
  clearance: number; // distance from other plane (mm)
}

export interface Module2QA1Params {
  baseEdge: number; // mm (default 50)
  axisHeight: number; // mm (default 70)
  thetaAxis: number; // deg inclination of axis to HP (default 45)
  phiEdge: number; // deg inclination of resting base edge to VP (default 60)
  stage: 1 | 2 | 3;
  showHidden: boolean;
}

export interface Module2QA2Params {
  baseEdge: number; // mm (default 20)
  axisHeight: number; // mm (default 60)
  thetaSlant: number; // deg inclination of slant edge oa to HP (default 45)
  phiSlant: number; // deg true inclination of slant edge oa to VP (default 30)
  stage: 1 | 2 | 3;
  showHidden: boolean;
  showBetaConstruction: boolean;
}

export interface Module2QA3Params {
  diameter: number; // mm (default 50)
  axisHeight: number; // mm (default 65)
  phiGenerator: number; // deg inclination of resting generator oa to VP (default 50)
  stage: 1 | 2 | 3;
  showHidden: boolean;
  showGenerators: boolean;
}

export interface Module2QA4Params {
  baseEdge: number; // mm (default 30)
  axisHeight: number; // mm (default 65)
  thetaAxis: number; // deg inclination of axis to HP (default 30)
  betaAxis: number; // deg inclination of TV of axis to XY (default 35)
  stage: 1 | 2 | 3;
  showHidden: boolean;
}

export interface Module2QA5Params {
  baseEdge: number; // mm (default 30)
  axisHeight: number; // mm (default 70)
  thetaFace: number; // deg inclination of rectangular face 12ba to HP (default 45)
  phiEdge: number; // deg inclination of resting base edge 12 to VP (default 30)
  stage: 1 | 2 | 3;
  showHidden: boolean;
}

export interface Module2QA6Params {
  baseEdge: number; // mm (default 20)
  axisHeight: number; // mm (default 40)
  thetaAxis: number; // deg inclination of axis to HP (default 30)
  phiAxis: number; // deg true inclination of axis to VP (default 45)
  stage: 1 | 2 | 3;
  showHidden: boolean;
  showBetaConstruction: boolean;
}

export interface Module2QA7Params {
  diameter: number; // mm (default 40)
  axisHeight: number; // mm (default 60)
  thetaAxis: number; // deg inclination of axis to HP (default 30)
  phiAxis: number; // deg true inclination of axis to VP (default 30)
  stage: 1 | 2 | 3;
  showHidden: boolean;
  showGenerators: boolean;
  showBetaConstruction: boolean;
}

export interface Module2QA8Params {
  baseWidth: number; // mm shorter base edge (default 25)
  baseLength: number; // mm longer resting base edge on VP (default 35)
  axisHeight: number; // mm axis height (default 50)
  phiAxis: number; // deg inclination of axis to VP (default 35)
  thetaEdge: number; // deg inclination of resting longer base edge to HP (default 45)
  stage: 1 | 2 | 3;
  showHidden: boolean;
}

export interface Module2Params {
  solid: SolidShape;
  baseSide: number;
  axisHeight: number;
  theta: number;
  phi: number;
  restingOn: 'edge' | 'corner';
  stage: 1 | 2 | 3;
}

export type CuttingPlaneType = 'horizontal' | 'vertical' | 'aip' | 'avp';

export interface Module3CuttingPlaneParams {
  planeType: CuttingPlaneType;
  solid: 'square_prism' | 'hexagonal_prism' | 'square_pyramid' | 'cylinder';
  cutHeight: number; // mm from HP (for horizontal & aip, default 32)
  cutDepth: number; // mm from VP (for vertical & avp, default 36)
  angle: number; // deg inclination (θ for aip, φ for avp, default 38)
  showRemoved: boolean;
  showTrueShape: boolean;
}

export interface Module3QA1Params {
  baseEdge: number; // mm (default 40)
  axisHeight: number; // mm (default 90)
  faceAngle: number; // deg inclination of rectangular face to VP (default 30)
  cutAngle: number; // deg inclination of AIP section plane to HP (default 60)
  distBelowTop: number; // mm below top end on axis (default 20)
  showRemoved: boolean;
  showTrueShape: boolean;
}

export type BaseConditionType =
  | 'pent_par_near'
  | 'pent_par_away'
  | 'pent_perp_left'
  | 'pent_perp_right'
  | 'hex_par'
  | 'hex_perp';

export interface Module3BaseConditionParams {
  condition: BaseConditionType;
  baseEdge: number; // mm (default 30)
  axisHeight: number; // mm (default 55)
  showPrismGhost: boolean;
}

export interface Module3QA2Params {
  baseEdge: number; // mm (default 30)
  axisHeight: number; // mm (default 70)
  edgeSide: 'near' | 'away'; // parallel edge nearer VP or away from VP
  cutAngle: number; // deg inclination of AIP to HP (default 45)
  cutHeight: number; // mm above HP on axis (default 35 = midpoint)
  showRemoved: boolean;
  showTrueShape: boolean;
}

export interface Module3QA3Params {
  baseEdge: number; // mm (default 25)
  axisHeight: number; // mm (default 60)
  cutAngle: number; // deg inclination of AIP to HP (default 30)
  distFromVertex: number; // mm below apex on axis (default 25)
  showRemoved: boolean;
  showTrueShape: boolean;
}

export interface Module3QA4Params {
  baseEdge: number; // mm (default 25)
  axisHeight: number; // mm (default 70)
  cutAngle: number; // deg inclination of AIP to HP (default 45)
  distFromBase: number; // mm above base on axis (default 15)
  showRemoved: boolean;
  showTrueShape: boolean;
}

export interface Module3QA5Params {
  diameter: number; // mm (default 60)
  axisHeight: number; // mm (default 70)
  cutAngle: number; // deg inclination of AIP to HP (default 60)
  distBelowTop: number; // mm below top end on axis (default 0 = top end of axis)
  showRemoved: boolean;
  showTrueShape: boolean;
}

export interface Module3DevParams {
  size: number; // base edge or diameter (mm)
  axisHeight: number; // mm
  cutAngle: number; // deg inclination of AIP to HP
  cutHeight: number; // mm above HP on axis
  showRemoved: boolean;
  showSectionTV: boolean;
}

export interface Module3Params {
  solid: 'square_pyramid' | 'hexagonal_prism' | 'cylinder' | 'cone';
  baseSide: number;
  axisHeight: number;
  sectionAngle: number;
  cutHeight: number;
  showRemovedTop: boolean;
  showDevelopment: boolean;
}

export interface Module4ConceptParams {
  sampleSize: number; // cube/prism side mm (default 50)
  compareMode: 'both' | 'view' | 'projection';
  showIsoScaleDiagram: boolean;
}

export interface Module4QA1Params {
  baseEdge: number; // mm (default 30)
  axisHeight: number; // mm (default 70)
  showHidden: boolean;
}

export interface Module4QA2Params {
  plateSide: number; // mm (default 70)
  plateHeight: number; // mm (default 15)
  sphereRadius: number; // mm (default 30)
  showIsoAxes: boolean;
}

export interface Module4QA3Params {
  baseDia: number; // mm (default 90)
  topDia: number; // mm (default 50)
  coneHeight: number; // mm (default 80)
  sphereDia: number; // mm (default 60)
  useIsoScale: boolean;
}

export interface Module4QA4Params {
  baseSide: number; // mm (default 40)
  topSide: number; // mm (default 25)
  frustumHeight: number; // mm (default 70)
  hemiDia: number; // mm (default 40)
  useIsoScale: boolean; // default true (Question asks for isometric projection!)
}

export interface Module4QA5Params {
  slabSide: number; // mm (default 30)
  slabHeight: number; // mm (default 20)
  pyrSide: number; // mm (default 24)
  pyrHeight: number; // mm (default 40)
  useIsoScale: boolean;
}

export interface Module4QA6Params {
  discDia: number; // mm (default 60)
  discHeight: number; // mm (default 40)
  triEdge: number; // mm (default 30)
  triHeight: number; // mm (default 50)
  useIsoScale: boolean;
}

export interface LineToggleOption {
  key: string;
  label: string;
}

export interface EGSimulationState {
  activeScreen: 'home' | 'module' | 'simulation';
  activeModule: ModuleId;
  activeSimId: SimulationId;
  lineVisibility: Record<string, boolean>;
  c1: Concept1Params;
  m1: Module1LineParams;
  c3: Concept3Params;
  m1qa1: Module1QA1Params;
  m1qa2: Module1QA1Params;
  m1qa3: Module1QA3Params;
  m1qa4: Module1QA4Params;
  m1qa5: Module1QA5Params;
  m1qa6: Module1QA6Params;
  m1qa7: Module1QA7Params;
  m1qa8: Module1QA8Params;
  m1qa9: Module1QA9Params;
  m2c1: Module2AxisRuleParams;
  m2qa1: Module2QA1Params;
  m2qa2: Module2QA2Params;
  m2qa3: Module2QA3Params;
  m2qa4: Module2QA4Params;
  m2qa5: Module2QA5Params;
  m2qa6: Module2QA6Params;
  m2qa7: Module2QA7Params;
  m2qa8: Module2QA8Params;
  m2: Module2Params;
  m3c1: Module3CuttingPlaneParams;
  m3c2: Module3BaseConditionParams;
  m3qa1: Module3QA1Params;
  m3qa2: Module3QA2Params;
  m3qa3: Module3QA3Params;
  m3qa4: Module3QA4Params;
  m3qa5: Module3QA5Params;
  m3qa6: Module3DevParams;
  m3qa7: Module3DevParams;
  m3qa8: Module3DevParams;
  m3qa9: Module3DevParams;
  m3qa10: Module3DevParams;
  m3qa11: Module3DevParams;
  m3: Module3Params;
  m4c1: Module4ConceptParams;
  m4qa1: Module4QA1Params;
  m4qa2: Module4QA2Params;
  m4qa3: Module4QA3Params;
  m4qa4: Module4QA4Params;
  m4qa5: Module4QA5Params;
  m4qa6: Module4QA6Params;
}

export interface ConstructionStep {
  stepNumber: number;
  title: string;
  description: string;
  formula?: string;
}

export interface ComputedMetric {
  label: string;
  value: string;
}

export interface SimulationItem {
  id: SimulationId;
  moduleId: ModuleId;
  kind: SimulationKind;
  topicLabel: string;
  code: string;
  title: string;
  summary: string;
  bullets?: string[];
}

export interface ModuleSectionInfo {
  id: ModuleId;
  numberLabel: string;
  shortLabel: string;
  title: string;
  description: string;
}
