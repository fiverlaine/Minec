
import React from 'react';

export const Crosshair: React.FC = () => {
  return (
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none z-20">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-full bg-white opacity-75"></div>
      <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-full bg-white opacity-75"></div>
    </div>
  );
};
