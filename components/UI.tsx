
import React from 'react';
import type { Stats } from '../types';

interface UIProps {
  stats: Stats;
}

export const UI: React.FC<UIProps> = ({ stats }) => {
  return (
    <div className="fixed top-5 left-5 z-10 bg-black bg-opacity-50 p-4 rounded-lg backdrop-blur-sm border border-gray-700 text-sm text-gray-200 shadow-lg">
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        <span className="font-bold">FPS:</span><span>{stats.fps}</span>
        <span className="font-bold">Position:</span><span>{stats.position}</span>
        <span className="font-bold">Chunk:</span><span>{stats.chunk}</span>
        <span className="font-bold">Mode:</span><span>{stats.mode}</span>
      </div>
    </div>
  );
};
