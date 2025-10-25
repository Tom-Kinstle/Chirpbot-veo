/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import {AppState, Scene} from '../types';
import LoadingIndicator from './LoadingIndicator';
import { ArrowPathIcon } from './icons';

interface SceneCardProps {
  scene: Scene;
  onPromptChange: (sceneId: number, newPrompt: string) => void;
  onRegenerate: (sceneId: number) => void;
}

const SceneCard: React.FC<SceneCardProps> = ({
  scene,
  onPromptChange,
  onRegenerate,
}) => {
  return (
    <div className="bg-gray-800/50 rounded-lg border border-gray-700 flex flex-col h-full">
      <div className="flex justify-between items-center p-4 border-b border-gray-700">
        <h3 className="text-lg font-semibold text-gray-200">
          Scene {scene.id}
        </h3>
        {(scene.status === AppState.SUCCESS || scene.status === AppState.ERROR) && (
          <button
            onClick={() => onRegenerate(scene.id)}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full transition-colors"
            aria-label={`Regenerate scene ${scene.id}`}
            title={`Regenerate scene ${scene.id}`}
            >
            <ArrowPathIcon className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="p-4 flex-grow flex flex-col">
        <div className="aspect-video w-full bg-black rounded-md mb-4 flex items-center justify-center overflow-hidden">
          {scene.status === AppState.IDLE && (
             <p className="text-gray-500 text-sm">Video will appear here</p>
          )}
          {scene.status === AppState.LOADING && <LoadingIndicator />}
          {scene.status === AppState.SUCCESS && scene.videoUrl && (
            <video
              src={scene.videoUrl}
              controls
              autoPlay
              loop
              className="w-full h-full object-contain"
            />
          )}
          {scene.status === AppState.ERROR && (
            <div className="text-center p-4">
              <p className="text-red-400 font-semibold mb-2">Generation Failed</p>
              <p className="text-red-300 text-xs">{scene.errorMessage}</p>
            </div>
          )}
        </div>
        <textarea
          value={scene.prompt}
          onChange={(e) => onPromptChange(scene.id, e.target.value)}
          placeholder={`Describe scene ${scene.id}...`}
          disabled={scene.status === AppState.LOADING}
          className="w-full flex-grow bg-[#1f1f1f] border border-gray-600 rounded-lg p-2.5 resize-none text-base text-gray-200 placeholder-gray-500 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-700/50 disabled:cursor-not-allowed"
          rows={4}
        />
      </div>
    </div>
  );
};

export default SceneCard;
