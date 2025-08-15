
import React, { useState } from 'react';
import { Game } from './components/Game';
import { UI } from './components/UI';
import { Inventory } from './components/Inventory';
import { Instructions } from './components/Instructions';
import { Crosshair } from './components/Crosshair';
import type { Stats, BlockType } from './types';
import { BLOCK_TYPES } from './lib/constants';

function App() {
  const [stats, setStats] = useState<Stats>({
    fps: 0,
    position: '0, 0, 0',
    chunk: '0, 0',
    mode: 'Survival',
  });

  const [selectedBlock, setSelectedBlock] = useState<BlockType>(BLOCK_TYPES[0]);

  return (
    <div className="w-screen h-screen overflow-hidden text-white font-sans">
      <Game onStatsUpdate={setStats} selectedBlock={selectedBlock} />
      <Crosshair />
      <UI stats={stats} />
      <Inventory 
        blockTypes={BLOCK_TYPES} 
        selectedBlock={selectedBlock} 
        onSelectBlock={setSelectedBlock} 
      />
      <Instructions />
    </div>
  );
}

export default App;
