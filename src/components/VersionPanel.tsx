import React, { useState, useMemo } from 'react';
import { GitBranch, Clock, RefreshCw, Trash2, Grid, Thermometer, Square, Flame, ChevronRight, ChevronDown, Sparkles } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';
import api from '../services/api';
import type { ExperimentVersion, VersionChangeType } from '@shared/types';

const changeTypeIcon: Record<VersionChangeType, React.ReactNode> = {
  grid: <Grid className="w-3 h-3" />,
  boundary: <Thermometer className="w-3 h-3" />,
  material: <Square className="w-3 h-3" />,
  heatSource: <Flame className="w-3 h-3" />,
  other: <Sparkles className="w-3 h-3" />,
};

const changeTypeColor: Record<VersionChangeType, string> = {
  grid: 'text-blue-400',
  boundary: 'text-orange-400',
  material: 'text-purple-400',
  heatSource: 'text-red-400',
  other: 'text-slate-400',
};

interface VersionNodeProps {
  version: ExperimentVersion;
  children: ExperimentVersion[];
  allVersions: ExperimentVersion[];
  depth: number;
  isActive: boolean;
  onRestore: (v: ExperimentVersion) => void;
  onBranch: (v: ExperimentVersion) => void;
  onDelete: (v: ExperimentVersion) => void;
}

const VersionNode: React.FC<VersionNodeProps> = ({
  version,
  children,
  allVersions,
  depth,
  isActive,
  onRestore,
  onBranch,
  onDelete,
}) => {
  const [expanded, setExpanded] = useState(true);
  const formatDate = (timestamp: number) =>
    new Date(timestamp).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  const hasChildren = children.length > 0;

  return (
    <div className="relative">
      <div
        className={`group flex items-start gap-2 p-2 rounded-lg transition-all cursor-pointer ${
          isActive
            ? 'bg-blue-500/20 border border-blue-500/50'
            : 'hover:bg-slate-700/50 border border-transparent'
        }`}
        style={{ marginLeft: depth * 16 }}
      >
        <div className="pt-0.5">
          {hasChildren ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              className="p-0.5 hover:bg-slate-600 rounded text-slate-400"
            >
              {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <div className="w-4 h-4" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <GitBranch className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
            <span className={`text-sm font-medium truncate ${isActive ? 'text-blue-300' : 'text-slate-200'}`}>
              {version.versionName}
            </span>
            {version.branchName && (
              <span className="text-xs px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded">
                {version.branchName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
            <Clock className="w-3 h-3" />
            {formatDate(version.createdAt)}
          </div>

          <div className="flex flex-wrap gap-1 mt-1.5">
            {version.changeTypes.map((t) => (
              <span
                key={t}
                className={`flex items-center gap-0.5 px-1 py-0.5 bg-slate-700/50 rounded ${changeTypeColor[t]}`}
                title={t}
              >
                {changeTypeIcon[t]}
              </span>
            ))}
          </div>

          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            {version.changeSummary}
          </p>

          <div className="flex flex-wrap gap-1 mt-1.5">
            {version.keyParams.grid && (
              <span className="text-[10px] px-1.5 py-0.5 bg-blue-500/10 text-blue-400 rounded">
                {version.keyParams.grid.width}×{version.keyParams.grid.height}
              </span>
            )}
            {version.keyParams.materialId && (
              <span className="text-[10px] px-1.5 py-0.5 bg-purple-500/10 text-purple-400 rounded">
                {version.keyParams.materialId}
              </span>
            )}
            {version.keyParams.heatSourceCount !== undefined && (
              <span className="text-[10px] px-1.5 py-0.5 bg-red-500/10 text-red-400 rounded">
                {version.keyParams.heatSourceCount} 热源
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRestore(version);
            }}
            className="p-1 hover:bg-blue-500/20 rounded text-blue-400"
            title="恢复此版本"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onBranch(version);
            }}
            className="p-1 hover:bg-emerald-500/20 rounded text-emerald-400"
            title="从这里创建分支"
          >
            <GitBranch className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(version);
            }}
            className="p-1 hover:bg-red-500/20 rounded text-red-400"
            title="删除版本"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="mt-1 space-y-1">
          {children.map((child) => (
            <VersionNode
              key={child.id}
              version={child}
              children={allVersions.filter((v) => v.parentId === child.id)}
              allVersions={allVersions}
              depth={depth + 1}
              isActive={isActive}
              onRestore={onRestore}
              onBranch={onBranch}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const VersionPanel: React.FC = () => {
  const {
    versions,
    currentVersionId,
    currentExperimentId,
    loadVersion,
    setCurrentVersionId,
    removeVersion,
    addVersion,
  } = useSimulationStore();

  const expVersions = useMemo(
    () => versions.filter((v) => v.experimentId === currentExperimentId),
    [versions, currentExperimentId]
  );

  const rootVersions = useMemo(
    () => expVersions.filter((v) => v.parentId === null),
    [expVersions]
  );

  const handleRestore = (version: ExperimentVersion) => {
    loadVersion(version);
  };

  const handleBranch = async (version: ExperimentVersion) => {
    loadVersion(version);

    const newBranchName = `分支 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    const state = useSimulationStore.getState();
    const newVersion: ExperimentVersion = {
      id: `ver_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      experimentId: version.experimentId,
      parentId: version.id,
      versionName: `${newBranchName} 起点`,
      config: {
        id: state.currentExperimentId || version.config.id,
        name: version.config.name,
        createdAt: Date.now(),
        grid: state.grid,
        materialId: state.materialId,
        boundaryConditions: state.boundaryConditions,
        initialHeatSources: state.initialHeatSources.map((s) => ({ ...s })),
        totalSteps: state.totalSteps,
        timeStep: state.timeStep,
      },
      changeSummary: `从版本 "${version.versionName}" 创建分支`,
      changeTypes: ['other'],
      keyParams: {
        grid: state.grid,
        boundaryConditions: state.boundaryConditions,
        materialId: state.materialId,
        heatSourceCount: state.initialHeatSources.length,
        heatSources: state.initialHeatSources.map((s) => ({ ...s })),
        totalSteps: state.totalSteps,
      },
      createdAt: Date.now(),
      branchName: newBranchName,
    };

    try {
      await api.versions.create(newVersion);
      addVersion(newVersion);
      setCurrentVersionId(newVersion.id);
    } catch (error) {
      console.error('创建分支版本失败:', error);
    }
  };

  const handleDelete = async (version: ExperimentVersion) => {
    try {
      await api.versions.delete(version.id);
      removeVersion(version.id);
      if (currentVersionId === version.id) {
        setCurrentVersionId(null);
      }
    } catch (error) {
      console.error('删除版本失败:', error);
    }
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col min-h-0 border-t border-slate-700">
      <div className="px-4 py-3 border-b border-slate-700 shrink-0">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-emerald-400" />
          版本树
          <span className="text-xs font-normal text-slate-500">({expVersions.length})</span>
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {!currentExperimentId ? (
          <div className="text-center py-6 text-slate-500">
            <GitBranch className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">请先保存实验</p>
            <p className="text-xs mt-1">保存后可查看版本历史</p>
          </div>
        ) : expVersions.length === 0 ? (
          <div className="text-center py-6 text-slate-500">
            <GitBranch className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">暂无版本记录</p>
            <p className="text-xs mt-1">修改参数后保存会自动生成版本</p>
          </div>
        ) : (
          rootVersions.map((root) => (
            <VersionNode
              key={root.id}
              version={root}
              children={expVersions.filter((v) => v.parentId === root.id)}
              allVersions={expVersions}
              depth={0}
              isActive={currentVersionId === root.id}
              onRestore={handleRestore}
              onBranch={handleBranch}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default VersionPanel;
