/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useRef} from 'react';
import {AppState, ImageFile, Scene} from '../types';
import SceneCard from './VideoResult';
import {ArrowPathIcon, ArrowRightIcon, PlusIcon, XMarkIcon} from './icons';

const fileToBase64 = (file: File): Promise<ImageFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      if (base64) {
        resolve({file, base64});
      } else {
        reject(new Error('Failed to read file as base64.'));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

const ImageUpload: React.FC<{
  onSelect: (image: ImageFile) => void;
  onRemove?: () => void;
  image?: ImageFile | null;
  label: React.ReactNode;
}> = ({onSelect, onRemove, image, label}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const imageFile = await fileToBase64(file);
        onSelect(imageFile);
      } catch (error) {
        console.error('Error converting file:', error);
      }
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  if (image) {
    return (
      <div className="relative w-28 h-20 group">
        <img
          src={URL.createObjectURL(image.file)}
          alt="preview"
          className="w-full h-full object-cover rounded-lg"
        />
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-1 right-1 w-6 h-6 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label="Remove image">
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="w-28 h-20 bg-gray-700/50 hover:bg-gray-700 border-2 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-white transition-colors">
      <PlusIcon className="w-6 h-6" />
      <span className="text-xs mt-1">{label}</span>
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
    </button>
  );
};

interface StoryEditorProps {
  scenes: Scene[];
  globalReferences: ImageFile[];
  appState: AppState;
  onPromptChange: (sceneId: number, newPrompt: string) => void;
  onAddReference: (imageFile: ImageFile) => void;
  onRemoveReference: (index: number) => void;
  onGenerate: () => void;
  onRegenerate: (sceneId: number) => void;
  onStartOver: () => void;
}

const StoryEditor: React.FC<StoryEditorProps> = ({
  scenes,
  globalReferences,
  appState,
  onPromptChange,
  onAddReference,
  onRemoveReference,
  onGenerate,
  onRegenerate,
  onStartOver,
}) => {
  const isGenerating = appState === AppState.LOADING;
  const isFinished = appState === AppState.SUCCESS || appState === AppState.ERROR;

  const hasPrompts = scenes.some((s) => s.prompt.trim().length > 0);
  const isGenerateDisabled =
    isGenerating || globalReferences.length === 0 || !hasPrompts;

  let tooltipText = '';
  if (globalReferences.length === 0 && !hasPrompts) {
    tooltipText = 'Add at least one reference image and write a prompt.';
  } else if (globalReferences.length === 0) {
    tooltipText = 'Add at least one reference image to maintain continuity.';
  } else if (!hasPrompts) {
    tooltipText = 'Write a prompt for at least one scene.';
  }

  return (
    <div className="w-full space-y-6">
      <div className="p-6 bg-gray-800/50 rounded-lg border border-gray-700">
        <h2 className="text-xl font-semibold mb-4 text-gray-200">
          Global References
        </h2>
        <p className="text-sm text-gray-400 mb-4">
          Upload images of characters or objects to keep them consistent across
          all scenes. (Max 3)
        </p>
        <div className="flex flex-wrap gap-4">
          {globalReferences.map((img, index) => (
            <ImageUpload
              key={index}
              image={img}
              label=""
              onSelect={() => {}}
              onRemove={() => onRemoveReference(index)}
            />
          ))}
          {globalReferences.length < 3 && (
            <ImageUpload
              label="Add Reference"
              onSelect={(img) => onAddReference(img)}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {scenes.map((scene) => (
          <SceneCard
            key={scene.id}
            scene={scene}
            onPromptChange={onPromptChange}
            onRegenerate={onRegenerate}
          />
        ))}
      </div>

      <div className="flex justify-center items-center pt-4 gap-4">
        {isFinished ? (
          <button
            onClick={onStartOver}
            className="flex items-center gap-2 px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-colors text-lg">
            <ArrowPathIcon className="w-6 h-6" />
            Start New Story
          </button>
        ) : (
          <div className="relative group">
            <button
              onClick={onGenerate}
              disabled={isGenerateDisabled}
              className="flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors text-lg">
              <ArrowRightIcon className="w-6 h-6" />
              {isGenerating ? 'Generating...' : 'Generate Story'}
            </button>
            {isGenerateDisabled && !isGenerating && tooltipText && (
              <div
                role="tooltip"
                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs px-3 py-1.5 bg-gray-900 border border-gray-700 text-white text-sm rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                {tooltipText}
              </div>
            )}
          </div>
        )}
      </div>
       <p className="text-xs text-gray-500 text-center mt-2 px-4">
          Veo is a paid-only model. You will be charged on your Cloud project. See{' '}
          <a
            href="https://ai.google.dev/gemini-api/docs/pricing#veo-3"
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-400 hover:underline"
          >
            pricing details
          </a>
          .
        </p>
    </div>
  );
};

export default StoryEditor;
