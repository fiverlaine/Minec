
import React from 'react';

export const Instructions: React.FC = () => {
  return (
    <div className="fixed bottom-5 right-5 z-10 bg-black bg-opacity-50 p-4 rounded-lg backdrop-blur-sm border border-gray-700 text-xs text-gray-300 shadow-lg max-w-xs">
      <h3 className="font-bold text-sm mb-2 text-white">Controls</h3>
      <ul className="space-y-1">
        <li><span className="font-semibold text-gray-100 w-24 inline-block">WASD</span> Move</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Mouse</span> Look / Camera</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Left Click</span> Break Block</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Right Click</span> Place Block</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">C</span> Toggle Camera</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">F</span> Toggle Fly Mode</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Scroll</span> Change Block</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Ctrl + Scroll</span> Zoom Camera</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Shift</span> Sprint / Descend</li>
        <li><span className="font-semibold text-gray-100 w-24 inline-block">Space</span> Jump / Ascend</li>
      </ul>
    </div>
  );
};
