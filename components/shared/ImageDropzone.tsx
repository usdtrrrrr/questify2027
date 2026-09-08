'use client';

import React, { useState, useRef, useCallback } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  X, 
  Link as LinkIcon, 
  Check, 
  Loader2, 
  Sparkles, 
  AlertCircle 
} from 'lucide-react';

interface ImageDropzoneProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
}

const PRESET_DIAGRAMS = [
  {
    name: 'Computer Motherboard',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
    type: 'Hardware'
  },
  {
    name: 'Circuit Board & Microchip',
    url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&q=80',
    type: 'Electronics'
  },
  {
    name: 'Computer Network Topology',
    url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&q=80',
    type: 'Networking'
  }
];

export function ImageDropzone({
  value,
  onChange,
  label = 'Question Image / Diagram',
  helperText = 'Drag and drop an image or diagram (PNG, JPG, WebP, SVG up to 10MB)',
  required = false,
  className = ''
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    setUploadError(null);

    // Validate size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size exceeds 10MB. Please choose a smaller image.');
      return;
    }

    // Validate type
    if (!file.type.startsWith('image/')) {
      setUploadError('Only image files (PNG, JPG, SVG, WebP, GIF) are accepted.');
      return;
    }

    setUploading(true);

    // Optimistically read as Data URL first for instant client preview
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        onChange(dataUrl);
      }

      // Try server upload
      try {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/uploads/image', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          const json = await res.json();
          if (json.url) {
            onChange(json.url);
          }
        }
      } catch (err) {
        console.warn('Server upload error, using local data URL fallback:', err);
      } finally {
        setUploading(false);
      }
    };

    reader.onerror = () => {
      setUploadError('Failed to read image file.');
      setUploading(false);
    };

    reader.readAsDataURL(file);
  }, [onChange]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleApplyManualUrl = () => {
    if (manualUrl.trim()) {
      onChange(manualUrl.trim());
      setManualUrl('');
      setShowUrlInput(false);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
          <span>{label}</span>
          {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
        >
          <LinkIcon className="w-3 h-3" />
          {showUrlInput ? 'Hide URL input' : 'Paste web link'}
        </button>
      </div>

      {uploadError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {showUrlInput && (
        <div className="flex gap-2 items-center p-2.5 bg-gray-50 border border-gray-200 rounded-xl">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://example.com/diagram.png"
            className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={handleApplyManualUrl}
            className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-colors"
          >
            Apply
          </button>
        </div>
      )}

      {/* When an image is already selected/uploaded */}
      {value ? (
        <div className="relative rounded-2xl overflow-hidden border-2 border-indigo-200 bg-gray-900/5 group">
          <div className="p-2 bg-white/90 backdrop-blur-xs border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-700 truncate max-w-[70%]">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="truncate">{value.startsWith('data:') ? 'Custom Uploaded Image' : value}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
              >
                Change Image
              </button>
              <button
                type="button"
                onClick={() => onChange('')}
                className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative max-h-56 overflow-hidden flex items-center justify-center bg-gray-950/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Question preview"
              className="w-auto max-h-56 object-contain"
            />
            {uploading && (
              <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs flex flex-col items-center justify-center text-white text-xs font-bold gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
                <span>Uploading image...</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Empty Drag and Drop State */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`p-6 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-indigo-600 bg-indigo-50/80 scale-[1.01]'
              : 'border-gray-300 hover:border-indigo-400 bg-gray-50/60 hover:bg-indigo-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/webp, image/svg+xml, image/gif"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2.5">
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>

          <p className="text-sm font-bold text-gray-800">
            {uploading ? 'Processing Image...' : 'Drag and drop your image here'}
          </p>
          <p className="text-xs text-gray-500 font-medium mt-1">
            {helperText} or <span className="text-indigo-600 font-bold underline">browse files</span>
          </p>

          {/* Quick preset diagrams */}
          <div className="mt-4 pt-3 border-t border-gray-200/80 flex flex-wrap items-center justify-center gap-1.5 text-xs">
            <span className="text-gray-400 text-[11px] font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" /> Or pick a sample:
            </span>
            {PRESET_DIAGRAMS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(preset.url);
                }}
                className="px-2.5 py-1 bg-white hover:bg-indigo-50 border border-gray-200 hover:border-indigo-300 rounded-lg text-gray-700 font-medium text-[11px] transition-all cursor-pointer shadow-2xs"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
