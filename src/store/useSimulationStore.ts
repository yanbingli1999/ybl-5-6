import { create } from 'zustand';
import type {
  Material,
  GridConfig,
  BoundaryConditions,
  HeatSource,
  ExperimentConfig,
  TemperatureSnapshot,
  ExperimentResult,
  SimulationMode,
  ExperimentVersion,
  VersionChangeType,
  VersionKeyParams,
} from '@shared/types';

interface SimulationState {
  mode: SimulationMode;
  currentStep: number;
  currentTemperature: number[][];
  temperatureHistory: number[][][];
  
  grid: GridConfig;
  boundaryConditions: BoundaryConditions;
  materialId: string;
  materials: Material[];
  diffusionCoefficient: number;
  initialHeatSources: HeatSource[];
  totalSteps: number;
  timeStep: number;
  playbackSpeed: number;
  minTemp: number;
  maxTemp: number;
  brushSize: number;
  brushTemperature: number;
  drawMode: 'heat' | 'erase' | 'none';
  
  snapshots: TemperatureSnapshot[];
  experiments: ExperimentConfig[];
  favorites: ExperimentResult[];
  versions: ExperimentVersion[];
  
  currentExperimentId: string | null;
  currentVersionId: string | null;
  lastSavedConfig: {
    grid: GridConfig;
    boundaryConditions: BoundaryConditions;
    materialId: string;
    heatSources: HeatSource[];
  } | null;
  hoveredCell: { x: number; y: number } | null;
  
  setMode: (mode: SimulationMode) => void;
  setCurrentStep: (step: number) => void;
  setCurrentTemperature: (temp: number[][]) => void;
  addTemperatureToHistory: (temp: number[][]) => void;
  clearHistory: () => void;
  
  setGrid: (grid: GridConfig) => void;
  setBoundaryConditions: (bc: BoundaryConditions) => void;
  setMaterialId: (id: string) => void;
  setMaterials: (materials: Material[]) => void;
  setDiffusionCoefficient: (alpha: number) => void;
  setInitialHeatSources: (sources: HeatSource[]) => void;
  addHeatSource: (source: HeatSource) => void;
  removeHeatSource: (index: number) => void;
  clearHeatSources: () => void;
  setTotalSteps: (steps: number) => void;
  setTimeStep: (dt: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setBrushSize: (size: number) => void;
  setBrushTemperature: (temp: number) => void;
  setDrawMode: (mode: 'heat' | 'erase' | 'none') => void;
  setTempRange: (min: number, max: number) => void;
  
  setSnapshots: (snapshots: TemperatureSnapshot[]) => void;
  addSnapshot: (snapshot: TemperatureSnapshot) => void;
  removeSnapshot: (id: string) => void;
  setExperiments: (experiments: ExperimentConfig[]) => void;
  setFavorites: (favorites: ExperimentResult[]) => void;
  setCurrentExperimentId: (id: string | null) => void;
  setHoveredCell: (cell: { x: number; y: number } | null) => void;

  setVersions: (versions: ExperimentVersion[]) => void;
  addVersion: (version: ExperimentVersion) => void;
  removeVersion: (id: string) => void;
  setCurrentVersionId: (id: string | null) => void;
  markConfigSaved: () => void;
  detectChanges: () => { hasChanges: boolean; changeTypes: VersionChangeType[]; summary: string; keyParams: VersionKeyParams };
  loadVersion: (version: ExperimentVersion) => void;
  
  reset: () => void;
}

const DEFAULT_GRID: GridConfig = {
  width: 50,
  height: 50,
  cellSize: 12,
};

const DEFAULT_BC: BoundaryConditions = {
  top: 25,
  bottom: 25,
  left: 25,
  right: 25,
  type: 'dirichlet',
};

function gridsEqual(a: GridConfig, b: GridConfig): boolean {
  return a.width === b.width && a.height === b.height && a.cellSize === b.cellSize;
}

function boundariesEqual(a: BoundaryConditions, b: BoundaryConditions): boolean {
  return a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right && a.type === b.type;
}

function heatSourcesEqual(a: HeatSource[], b: HeatSource[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((s, i) => {
    const t = b[i];
    return s.x === t.x && s.y === t.y && s.temperature === t.temperature && s.radius === t.radius;
  });
}

function createEmptyTemperature(grid: GridConfig): number[][] {
  const data: number[][] = [];
  for (let y = 0; y < grid.height; y++) {
    data[y] = new Array(grid.width).fill(25);
  }
  return data;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  mode: 'idle',
  currentStep: 0,
  currentTemperature: createEmptyTemperature(DEFAULT_GRID),
  temperatureHistory: [],
  
  grid: DEFAULT_GRID,
  boundaryConditions: DEFAULT_BC,
  materialId: 'copper',
  materials: [],
  diffusionCoefficient: 117e-6,
  initialHeatSources: [],
  totalSteps: 500,
  timeStep: 0.1,
  playbackSpeed: 30,
  minTemp: 0,
  maxTemp: 100,
  brushSize: 2,
  brushTemperature: 100,
  drawMode: 'heat',
  
  snapshots: [],
  experiments: [],
  favorites: [],
  versions: [],
  
  currentExperimentId: null,
  currentVersionId: null,
  lastSavedConfig: null,
  hoveredCell: null,
  
  setMode: (mode) => set({ mode }),
  setCurrentStep: (step) => set({ currentStep: step }),
  setCurrentTemperature: (temp) => set({ currentTemperature: temp }),
  addTemperatureToHistory: (temp) =>
    set((state) => ({
      temperatureHistory: [...state.temperatureHistory, temp],
    })),
  clearHistory: () => set({ temperatureHistory: [], currentStep: 0 }),
  
  setGrid: (grid) =>
    set({
      grid,
      currentTemperature: createEmptyTemperature(grid),
      temperatureHistory: [],
      currentStep: 0,
    }),
  setBoundaryConditions: (bc) => set({ boundaryConditions: bc }),
  setMaterialId: (id) => {
    const material = get().materials.find(m => m.id === id);
    if (material) {
      set({
        materialId: id,
        diffusionCoefficient: material.diffusionCoefficient,
      });
    }
  },
  setMaterials: (materials) => set({ materials }),
  setDiffusionCoefficient: (alpha) => set({ diffusionCoefficient: alpha }),
  setInitialHeatSources: (sources) => set({ initialHeatSources: sources }),
  addHeatSource: (source) =>
    set((state) => ({
      initialHeatSources: [...state.initialHeatSources, source],
    })),
  removeHeatSource: (index) =>
    set((state) => ({
      initialHeatSources: state.initialHeatSources.filter((_, i) => i !== index),
    })),
  clearHeatSources: () => set({ initialHeatSources: [] }),
  setTotalSteps: (steps) => set({ totalSteps: steps }),
  setTimeStep: (dt) => set({ timeStep: dt }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setBrushSize: (size) => set({ brushSize: size }),
  setBrushTemperature: (temp) => set({ brushTemperature: temp }),
  setDrawMode: (mode) => set({ drawMode: mode }),
  setTempRange: (min, max) => set({ minTemp: min, maxTemp: max }),
  
  setSnapshots: (snapshots) => set({ snapshots }),
  addSnapshot: (snapshot) =>
    set((state) => ({
      snapshots: [...state.snapshots, snapshot],
    })),
  removeSnapshot: (id) =>
    set((state) => ({
      snapshots: state.snapshots.filter(s => s.id !== id),
    })),
  setExperiments: (experiments) => set({ experiments }),
  setFavorites: (favorites) => set({ favorites }),
  setCurrentExperimentId: (id) => set({ currentExperimentId: id }),
  setHoveredCell: (cell) => set({ hoveredCell: cell }),

  setVersions: (versions) => set({ versions }),
  addVersion: (version) =>
    set((state) => ({
      versions: [...state.versions, version],
    })),
  removeVersion: (id) =>
    set((state) => ({
      versions: state.versions.filter(v => v.id !== id),
    })),
  setCurrentVersionId: (id) => set({ currentVersionId: id }),
  markConfigSaved: () => {
    const state = get();
    set({
      lastSavedConfig: {
        grid: { ...state.grid },
        boundaryConditions: { ...state.boundaryConditions },
        materialId: state.materialId,
        heatSources: state.initialHeatSources.map(s => ({ ...s })),
      },
    });
  },
  detectChanges: () => {
    const state = get();
    const last = state.lastSavedConfig;
    const changeTypes: VersionChangeType[] = [];
    const summaryParts: string[] = [];
    const keyParams: VersionKeyParams = {};

    if (!last) {
      return {
        hasChanges: true,
        changeTypes: ['grid', 'boundary', 'material', 'heatSource'],
        summary: '初始版本',
        keyParams: {
          grid: state.grid,
          boundaryConditions: state.boundaryConditions,
          materialId: state.materialId,
          heatSourceCount: state.initialHeatSources.length,
          heatSources: state.initialHeatSources,
          totalSteps: state.totalSteps,
        },
      };
    }

    if (!gridsEqual(state.grid, last.grid)) {
      changeTypes.push('grid');
      summaryParts.push(`网格 ${last.grid.width}×${last.grid.height} → ${state.grid.width}×${state.grid.height}`);
      keyParams.grid = state.grid;
    }

    if (!boundariesEqual(state.boundaryConditions, last.boundaryConditions)) {
      changeTypes.push('boundary');
      summaryParts.push('边界条件已更新');
      keyParams.boundaryConditions = state.boundaryConditions;
    }

    if (state.materialId !== last.materialId) {
      changeTypes.push('material');
      summaryParts.push(`材料 ${last.materialId} → ${state.materialId}`);
      keyParams.materialId = state.materialId;
    }

    if (!heatSourcesEqual(state.initialHeatSources, last.heatSources)) {
      changeTypes.push('heatSource');
      const diff = state.initialHeatSources.length - last.heatSources.length;
      if (diff > 0) summaryParts.push(`新增 ${diff} 个热源`);
      else if (diff < 0) summaryParts.push(`移除 ${-diff} 个热源`);
      else summaryParts.push('热源已调整');
      keyParams.heatSourceCount = state.initialHeatSources.length;
      keyParams.heatSources = state.initialHeatSources;
    }

    keyParams.totalSteps = state.totalSteps;

    return {
      hasChanges: changeTypes.length > 0,
      changeTypes,
      summary: summaryParts.length > 0 ? summaryParts.join('；') : '无变更',
      keyParams,
    };
  },
  loadVersion: (version: ExperimentVersion) => {
    const config = version.config;
    set({
      grid: config.grid,
      boundaryConditions: config.boundaryConditions,
      materialId: config.materialId,
      initialHeatSources: config.initialHeatSources,
      totalSteps: config.totalSteps,
      timeStep: config.timeStep,
      currentTemperature: createEmptyTemperature(config.grid),
      temperatureHistory: [],
      currentStep: 0,
      mode: 'idle',
      currentExperimentId: config.id,
      currentVersionId: version.id,
    });
    get().markConfigSaved();
  },
  
  reset: () =>
    set((state) => ({
      mode: 'idle',
      currentStep: 0,
      currentTemperature: createEmptyTemperature(state.grid),
      temperatureHistory: [],
    })),
}));

export default useSimulationStore;
