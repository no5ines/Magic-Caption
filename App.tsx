
import React, { useState, useRef, useCallback } from 'react';
import type { ImageFile } from './types';
import { fileToBase64 } from './utils/fileUtils';
import { editImageWithText, generateImageCaptions } from './services/geminiService';
import Spinner from './components/Spinner';
import { UploadIcon, WandIcon, EditIcon } from './components/icons';

const App: React.FC = () => {
  const [imageFile, setImageFile] = useState<ImageFile | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [captions, setCaptions] = useState<string[]>([]);
  const [selectedCaption, setSelectedCaption] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a valid image file (JPEG, PNG, WebP).');
      return;
    }
    
    setError(null);
    setEditedImage(null);
    setCaptions([]);
    setSelectedCaption('');

    try {
      const base64 = await fileToBase64(file);
      setImageFile({ file, base64 });
    } catch (err) {
      setError('Failed to process image file.');
      console.error(err);
    }
  };

  const handleEditImage = useCallback(async () => {
    if (!imageFile || !prompt.trim()) {
      setError("Please upload an image and enter an editing prompt.");
      return;
    }
    setIsLoading(true);
    setLoadingAction('edit');
    setError(null);
    setSelectedCaption('');

    try {
      const newImageBase64 = await editImageWithText(imageFile.base64, imageFile.file.type, prompt);
      setEditedImage(newImageBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
      setLoadingAction(null);
    }
  }, [imageFile, prompt]);

  const handleGenerateCaptions = useCallback(async () => {
    if (!imageFile) {
      setError("Please upload an image first.");
      return;
    }
    setIsLoading(true);
    setLoadingAction('caption');
    setError(null);
    setCaptions([]);
    setSelectedCaption('');

    try {
      const generatedCaptions = await generateImageCaptions(imageFile.base64, imageFile.file.type);
      setCaptions(generatedCaptions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
      setLoadingAction(null);
    }
  }, [imageFile]);
  
  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const displayedImageSrc = editedImage 
    ? `data:image/png;base64,${editedImage}`
    : imageFile 
    ? `data:${imageFile.file.type};base64,${imageFile.base64}`
    : null;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-8">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
                Gemini Image Magic
            </h1>
            <p className="mt-2 text-lg text-gray-400">Edit images with text and generate meme captions with AI.</p>
        </header>

        {error && (
            <div className="mb-6 bg-red-900/50 border border-red-600 text-red-300 px-4 py-3 rounded-lg relative" role="alert">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{error}</span>
                <span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setError(null)}>
                  <svg className="fill-current h-6 w-6 text-red-400" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
                </span>
            </div>
        )}
        
        <div className="grid lg:grid-cols-12 gap-8">
            {/* Controls Panel */}
            <div className="lg:col-span-4 space-y-6">
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                    <h2 className="text-xl font-bold mb-4 text-cyan-300">1. Upload Image</h2>
                    <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden" />
                    <button
                      onClick={triggerFileInput}
                      className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105"
                    >
                        <UploadIcon className="w-6 h-6" />
                        <span>{imageFile ? 'Change Image' : 'Select Image'}</span>
                    </button>
                </div>

                {imageFile && (
                    <>
                        <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                            <h2 className="text-xl font-bold mb-4 text-purple-300">2. Edit Image</h2>
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="e.g., 'Add a retro filter', 'Make the sky look like a galaxy'"
                                className="w-full h-24 p-3 bg-gray-700 border-2 border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                            />
                            <button
                                onClick={handleEditImage}
                                disabled={isLoading || !prompt.trim()}
                                className="w-full mt-4 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105"
                            >
                                {isLoading && loadingAction === 'edit' ? <Spinner /> : <EditIcon className="w-5 h-5" />}
                                <span>{isLoading && loadingAction === 'edit' ? 'Editing...' : 'Apply Edit'}</span>
                            </button>
                        </div>
                        
                        <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                            <h2 className="text-xl font-bold mb-4 text-teal-300">3. Generate Meme Captions</h2>
                            <button
                                onClick={handleGenerateCaptions}
                                disabled={isLoading}
                                className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105"
                            >
                                {isLoading && loadingAction === 'caption' ? <Spinner /> : <WandIcon className="w-5 h-5" />}
                                <span>{isLoading && loadingAction === 'caption' ? 'Generating...' : 'Magic Caption'}</span>
                            </button>
                            {captions.length > 0 && (
                                <div className="mt-4 space-y-2">
                                    <p className="text-sm text-gray-400">Click a caption to add it to the image:</p>
                                    {captions.map((caption, index) => (
                                        <button
                                            key={index}
                                            onClick={() => setSelectedCaption(caption)}
                                            className="w-full text-left p-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition"
                                        >
                                            {caption}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Image Display */}
            <div className="lg:col-span-8 bg-gray-800 p-4 rounded-xl shadow-lg flex items-center justify-center aspect-video">
                {!displayedImageSrc ? (
                    <div className="text-center text-gray-500">
                      <UploadIcon className="w-16 h-16 mx-auto mb-4" />
                      <p>Upload an image to get started</p>
                    </div>
                ) : (
                    <div className="relative w-full h-full flex items-center justify-center">
                        {isLoading && <div className="absolute inset-0 bg-gray-900/70 flex items-center justify-center z-10 rounded-lg"><Spinner className="w-16 h-16 text-cyan-400" /></div>}
                        <img src={displayedImageSrc} alt="User content" className="max-w-full max-h-full object-contain rounded-md" />
                        {selectedCaption && (
                            <div className="absolute bottom-0 left-0 right-0 p-2 md:p-4 text-center">
                                <p 
                                    className="font-meme text-2xl md:text-4xl lg:text-5xl text-white uppercase tracking-wide"
                                    style={{ WebkitTextStroke: '2px black', textShadow: '3px 3px 6px #000' }}
                                >
                                    {selectedCaption}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;
