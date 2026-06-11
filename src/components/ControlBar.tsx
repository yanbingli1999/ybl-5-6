import React from 'react';
import { Play, Pause, RotateCcw, SkipForward, Save, Camera, GitBranch } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';
import useSimulation from '../hooks/useSimulation';
import api from '../services/api';
import type { TemperatureSnapshot, ExperimentVersion, ExperimentConfig } from '@shared/types';

export const ControlBar: React.FC = () => {
  const {
    currentStep,
    totalSteps,
    currentTemperature,
    currentExperimentId,
    currentVersionId,
    addSnapshot,
    setExperiments,
    experiments,
    setCurrentExperimentId,
    versions,
    addVersion,
    setCurrentVersionId,
    markConfigSaved,
    detectChanges,
    setVersions,
  } = useSimulationStore();

  const { play, pause, reset, stepForward, isRunning, isPaused, isFinished, isIdle } = useSimulation();

  const generateId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const handleSaveSnapshot = async () => {
    const snapshot: TemperatureSnapshot = {
      id: generateId('snap'),
      experimentId: currentExperimentId || 'default',
      step: currentStep,
      timestamp: Date.now(),
      temperatureData: currentTemperature.map(row => [...row]),
      name: `第 ${currentStep} 步`,
    };

    try {
      await api.snapshots.create(snapshot);
      addSnapshot(snapshot);
    } catch (error) {
      console.error('保存快照失败:', error);
    }
  };

  const buildConfig = (id: string): ExperimentConfig => {
    const state = useSimulationStore.getState();
    return {
      id,
      name: `实验 ${new Date().toLocaleString('zh-CN')}`,
      createdAt: Date.now(),
      grid: { ...state.grid },
      materialId: state.materialId,
      boundaryConditions: { ...state.boundaryConditions },
      initialHeatSources: state.initialHeatSources.map(s => ({ ...s })),
      totalSteps: state.totalSteps,
      timeStep: state.timeStep,
    };
  };

  const createVersion = async (config: ExperimentConfig, parentId: string | null) => {
    const changeInfo = detectChanges();
    const state = useSimulationStore.getState();

    const expVersions = versions.filter(v => v.experimentId === config.id);
    const branchCount = expVersions.filter(v => v.parentId === parentId).length;
    const versionNum = parentId === null ? expVersions.filter(v => v.parentId === null).length + 1 : branchCount + 1;

    const versionName = parentId === null ? `v${versionNum}` : `v${versionNum}.${branchCount + 1}`;

    const version: ExperimentVersion = {
      id: generateId('ver'),
      experimentId: config.id,
      parentId,
      versionName: changeInfo.summary === '初始版本' ? '初始版本' : versionName,
      config,
      changeSummary: changeInfo.summary,
      changeTypes: changeInfo.changeTypes,
      keyParams: changeInfo.keyParams,
      createdAt: Date.now(),
    };

    try {
      await api.versions.create(version);
      addVersion(version);
      setCurrentVersionId(version.id);
      markConfigSaved();
      return version;
    } catch (error) {
      console.error('创建版本失败:', error);
      return null;
    }
  };

  const handleSaveExperiment = async () => {
    const state = useSimulationStore.getState();
    const changeInfo = state.detectChanges();

    if (!currentExperimentId) {
      const newId = generateId('exp');
      const config = buildConfig(newId);

      try {
        await api.experiments.create(config);
        setCurrentExperimentId(newId);
        setExperiments([...state.experiments, config]);
        await createVersion(config, null);
      } catch (error) {
        console.error('保存实验失败:', error);
      }
    } else {
      if (!changeInfo.hasChanges) {
        return;
      }

      const config = buildConfig(currentExperimentId);
      const existingIdx = state.experiments.findIndex(e => e.id === currentExperimentId);
      if (existingIdx >= 0) {
        const updatedExperiments = [...state.experiments];
        updatedExperiments[existingIdx] = config;
        setExperiments(updatedExperiments);
      }

      try {
        await api.experiments.update(currentExperimentId, config);
        await createVersion(config, state.currentVersionId);
      } catch (error) {
        console.error('更新实验失败:', error);
      }
    }
  };

  const formatTime = (step: number) => {
    const time = step * 0.1;
    return `${time.toFixed(1)}s`;
  };

  return (
    <div className="h-20 bg-slate-900/95 backdrop-blur-sm border-t border-slate-700 px-6 flex items-center justify-between gap-6">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-slate-800 rounded-xl p-1">
          {isIdle || isPaused || isFinished ? (
            <button
              onClick={play}
              className="w-12 h-12 flex items-center justify-center bg-green-500 hover:bg-green-400 text-white rounded-xl transition-all hover:scale-105 shadow-lg shadow-green-500/30"
              title="播放"
            >
              <Play className="w-5 h-5 ml-0.5" />
            </button>
          ) : (
            <button
              onClick={pause}
              className="w-12 h-12 flex items-center justify-center bg-yellow-500 hover:bg-yellow-400 text-white rounded-xl transition-all hover:scale-105 shadow-lg shadow-yellow-500/30"
              title="暂停"
            >
              <Pause className="w-5 h-5" />
            </button>
          )}
          
          <button
            onClick={stepForward}
            disabled={isRunning}
            className="w-12 h-12 flex items-center justify-center bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all hover:scale-105"
            title="单步执行"
          >
            <SkipForward className="w-5 h-5" />
          </button>
          
          <button
            onClick={reset}
            className="w-12 h-12 flex items-center justify-center bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-all hover:scale-105"
            title="重置"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveSnapshot}
            className="flex items-center gap-2 px-4 py-2.5 bg-purple-500/90 hover:bg-purple-500 text-white rounded-xl transition-all hover:scale-105 shadow-lg shadow-purple-500/20 text-sm font-medium"
          >
            <Camera className="w-4 h-4" />
            保存快照
          </button>
          <button
            onClick={handleSaveExperiment}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-500/90 hover:bg-blue-500 text-white rounded-xl transition-all hover:scale-105 shadow-lg shadow-blue-500/20 text-sm font-medium"
          >
            <Save className="w-4 h-4" />
            保存实验 / 版本
            <GitBranch className="w-3.5 h-3.5 opacity-70" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-8">
        <div className="text-center">
          <div className="text-xs text-slate-400 font-medium">当前步数</div>
          <div className="text-2xl font-bold text-white font-mono">
            {currentStep} <span className="text-sm text-slate-500">/ {totalSteps}</span>
          </div>
        </div>
        
        <div className="w-px h-10 bg-slate-700" />
        
        <div className="text-center">
          <div className="text-xs text-slate-400 font-medium">模拟时间</div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">
            {formatTime(currentStep)}
          </div>
        </div>
        
        <div className="w-px h-10 bg-slate-700" />
        
        <div className="text-center">
          <div className="text-xs text-slate-400 font-medium">状态</div>
          <div className={`text-lg font-bold ${
            isRunning ? 'text-green-400' :
            isPaused ? 'text-yellow-400' :
            isFinished ? 'text-purple-400' :
            'text-slate-400'
          }`}>
            {isRunning ? '运行中' : isPaused ? '已暂停' : isFinished ? '已完成' : '待命'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-48 h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-green-500 to-yellow-500 transition-all duration-100"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
        <span className="text-xs text-slate-400 font-mono min-w-12">
          {((currentStep / totalSteps) * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
};

export default ControlBar;
