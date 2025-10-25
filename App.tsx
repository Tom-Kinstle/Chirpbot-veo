/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useCallback, useEffect, useState} from 'react';
import ApiKeyDialog from './components/ApiKeyDialog';
import StoryEditor from './components/PromptForm';
import {generateVideo} from './services/geminiService';
import {
  AppState,
  AspectRatio,
  GenerationMode,
  ImageFile,
  Resolution,
  Scene,
  VeoModel,
} from './types';

const initialScenes: Scene[] = [
  {id: 1, prompt: '', status: AppState.IDLE, videoUrl: null, errorMessage: null},
  {id: 2, prompt: '', status: AppState.IDLE, videoUrl: null, errorMessage: null},
  {id: 3, prompt: '', status: AppState.IDLE, videoUrl: null, errorMessage: null},
];

const App: React.FC = () => {
  const [scenes, setScenes] = useState<Scene[]>(initialScenes);
  const [globalReferences, setGlobalReferences] = useState<ImageFile[]>([]);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [showApiKeyDialog, setShowApiKeyDialog] = useState(false);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio) {
        try {
          if (!(await window.aistudio.hasSelectedApiKey())) {
            setShowApiKeyDialog(true);
          }
        } catch (error) {
          console.warn(
            'aistudio.hasSelectedApiKey check failed, assuming no key selected.',
            error,
          );
          setShowApiKeyDialog(true);
        }
      }
    };
    checkApiKey();
  }, []);

  const handleApiKeyDialogContinue = async () => {
    setShowApiKeyDialog(false);
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
    }
  };

  const handlePromptChange = (sceneId: number, newPrompt: string) => {
    setScenes((prevScenes) =>
      prevScenes.map((scene) =>
        scene.id === sceneId ? {...scene, prompt: newPrompt} : scene,
      ),
    );
  };

  const handleAddReference = (imageFile: ImageFile) => {
    setGlobalReferences((prev) => [...prev, imageFile]);
  };

  const handleRemoveReference = (indexToRemove: number) => {
    setGlobalReferences((prev) => prev.filter((_, i) => i !== indexToRemove));
  };

  const handleGenerateStory = useCallback(async () => {
    if (window.aistudio) {
      try {
        if (!(await window.aistudio.hasSelectedApiKey())) {
          setShowApiKeyDialog(true);
          return;
        }
      } catch (error) {
        console.warn(
          'aistudio.hasSelectedApiKey check failed, assuming no key selected.',
          error,
        );
        setShowApiKeyDialog(true);
        return;
      }
    }

    setAppState(AppState.LOADING);
    let hasError = false;

    for (const scene of scenes) {
      if (!scene.prompt.trim()) continue;

      setScenes((prev) =>
        prev.map((s) =>
          s.id === scene.id ? {...s, status: AppState.LOADING} : s,
        ),
      );

      try {
        const {objectUrl} = await generateVideo({
          prompt: scene.prompt,
          mode: GenerationMode.REFERENCES_TO_VIDEO,
          model: VeoModel.VEO,
          aspectRatio: AspectRatio.LANDSCAPE,
          resolution: Resolution.P720,
          referenceImages: globalReferences,
        });

        setScenes((prev) =>
          prev.map((s) =>
            s.id === scene.id
              ? {...s, status: AppState.SUCCESS, videoUrl: objectUrl}
              : s,
          ),
        );
      } catch (error) {
        hasError = true;
        const errorMessage =
          error instanceof Error ? error.message : 'An unknown error occurred.';
        console.error(`Scene ${scene.id} generation failed:`, error);

        setScenes((prev) =>
          prev.map((s) =>
            s.id === scene.id
              ? {...s, status: AppState.ERROR, errorMessage}
              : s,
          ),
        );

        // Stop on first error
        break;
      }
    }

    setAppState(hasError ? AppState.ERROR : AppState.SUCCESS);
  }, [scenes, globalReferences]);

  const handleRegenerateScene = useCallback(
    async (sceneId: number) => {
      if (window.aistudio) {
        try {
          if (!(await window.aistudio.hasSelectedApiKey())) {
            setShowApiKeyDialog(true);
            return;
          }
        } catch (error) {
          console.warn(
            'aistudio.hasSelectedApiKey check failed, assuming no key selected.',
            error,
          );
          setShowApiKeyDialog(true);
          return;
        }
      }

      const sceneToRegenerate = scenes.find((s) => s.id === sceneId);
      if (!sceneToRegenerate || !sceneToRegenerate.prompt.trim()) {
        console.error('Cannot regenerate scene: not found or prompt is empty.');
        return;
      }

      setAppState(AppState.LOADING);
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? {...s, status: AppState.LOADING, errorMessage: null, videoUrl: null}
            : s,
        ),
      );

      try {
        const {objectUrl} = await generateVideo({
          prompt: sceneToRegenerate.prompt,
          mode: GenerationMode.REFERENCES_TO_VIDEO,
          model: VeoModel.VEO,
          aspectRatio: AspectRatio.LANDSCAPE,
          resolution: Resolution.P720,
          referenceImages: globalReferences,
        });

        setScenes((prev) =>
          prev.map((s) =>
            s.id === sceneId
              ? {...s, status: AppState.SUCCESS, videoUrl: objectUrl}
              : s,
          ),
        );

        const anyOtherSceneHasError = scenes.some(
          (s) => s.id !== sceneId && s.status === AppState.ERROR,
        );
        setAppState(anyOtherSceneHasError ? AppState.ERROR : AppState.SUCCESS);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'An unknown error occurred.';
        console.error(`Scene ${sceneId} regeneration failed:`, error);
        setScenes((prev) =>
          prev.map((s) =>
            s.id === sceneId
              ? {...s, status: AppState.ERROR, errorMessage}
              : s,
          ),
        );
        setAppState(AppState.ERROR);
      }
    },
    [scenes, globalReferences],
  );

  const handleStartOver = () => {
    setScenes(initialScenes);
    setGlobalReferences([]);
    setAppState(AppState.IDLE);
  };

  return (
    <div className="h-screen bg-black text-gray-200 flex flex-col font-sans overflow-auto">
      {showApiKeyDialog && (
        <ApiKeyDialog onContinue={handleApiKeyDialogContinue} />
      )}
      <header className="py-6 flex justify-center items-center px-8 relative z-10 shrink-0">
        <h1 className="text-5xl font-semibold tracking-wide text-center bg-gradient-to-r from-indigo-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
          Veo Story Editor
        </h1>
      </header>
      <main className="w-full max-w-7xl mx-auto flex-grow flex flex-col p-4">
        <StoryEditor
          scenes={scenes}
          globalReferences={globalReferences}
          appState={appState}
          onPromptChange={handlePromptChange}
          onAddReference={handleAddReference}
          onRemoveReference={handleRemoveReference}
          onGenerate={handleGenerateStory}
          onRegenerate={handleRegenerateScene}
          onStartOver={handleStartOver}
        />
      </main>
    </div>
  );
};

export default App;
