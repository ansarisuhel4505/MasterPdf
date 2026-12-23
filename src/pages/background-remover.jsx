import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { removeBackground } from '@imgly/background-removal';
import {
  UploadCloud,
  Download,
  Palette,
  Settings,
  Sliders,
  FileDigit,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  X,
  Undo,
  Redo,
  ZoomIn,
  ZoomOut,
  Move,
  Save,
  Layers,
  Wand2,
} from 'lucide-react';

const PRESET_BGS = [
  { id: 'bg1', url: 'https://images.unsplash.com/photo-1616423640778-28d1b53229bd?auto=format&fit=crop&w=800&q=80', name: 'Luxury Studio' },
  { id: 'bg2', url: 'https://images.unsplash.com/photo-1508615039623-a25605d2b022?auto=format&fit=crop&w=800&q=80', name: 'Clean White' },
  { id: 'bg3', url: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=800&q=80', name: 'Dark Texture' },
  { id: 'bg4', url: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80', name: 'Creative Desk' },
  { id: 'bg5', url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80', name: 'Modern Room' },
  { id: 'bg6', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80', name: 'Liquid 3D' },
  { id: 'bg7', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80', name: 'Color Splash' },
  { id: 'bg8', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80', name: 'Neon Geometry' },
  { id: 'bg9', url: 'https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?auto=format&fit=crop&w=800&q=80', name: 'Vibrant Glass' },
  { id: 'bg10', url: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80', name: 'Pastel Dream' },
  { id: 'bg11', url: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80', name: 'Soft Gradient' },
  { id: 'bg12', url: 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=800&q=80', name: 'Cyberpunk Neon' },
  { id: 'bg13', url: 'https://images.unsplash.com/photo-1604871000636-074fa5117945?auto=format&fit=crop&w=800&q=80', name: 'Fluid Light' },
  { id: 'bg14', url: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=800&q=80', name: 'Warm Orange' },
  { id: 'bg15', url: 'https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=800&q=80', name: 'Galaxy Space' },
  { id: 'bg16', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', name: 'Tropical Beach' },
  { id: 'bg17', url: 'https://images.unsplash.com/photo-1500964757637-c85e8a162699?auto=format&fit=crop&w=800&q=80', name: 'Beautiful Peaks' },
  { id: 'bg18', url: 'https://images.unsplash.com/photo-1483728642387-6c3ba6c664f1?auto=format&fit=crop&w=800&q=80', name: 'Moody Forest' },
  { id: 'bg19', url: 'https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?auto=format&fit=crop&w=800&q=80', name: 'Classic Wood' },
  { id: 'bg20', url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=800&q=80', name: 'Mountain Lake' },
  { id: 'bg21', url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80', name: 'Glass Office' },
  { id: 'bg22', url: 'https://images.unsplash.com/photo-1553095066-5014bc7b7f2d?auto=format&fit=crop&w=800&q=80', name: 'Brick Wall' },
  { id: 'bg23', url: 'https://images.unsplash.com/photo-1501183638710-841dd1904471?auto=format&fit=crop&w=800&q=80', name: 'Cozy Room' },
  { id: 'bg24', url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=800&q=80', name: 'Abstract Paint' },
  { id: 'bg25', url: 'https://images.unsplash.com/photo-1519750783826-e2420f4d687f?auto=format&fit=crop&w=800&q=80', name: 'Clean Marble' },
];

const PRESET_GRADIENTS = [
  { id: 'grad1', colors: ['#667eea', '#764ba2'], name: 'Purple Blue' },
  { id: 'grad2', colors: ['#f093fb', '#f5576c'], name: 'Pink Red' },
  { id: 'grad3', colors: ['#4facfe', '#00f2fe'], name: 'Sky Blue' },
  { id: 'grad4', colors: ['#43e97b', '#38f9d7'], name: 'Green Teal' },
  { id: 'grad5', colors: ['#fa709a', '#fee140'], name: 'Sunset' },
];

const ToastContext = React.createContext({
  addToast: () => {},
  removeToast: () => {},
});

const useToast = () => React.useContext(ToastContext);

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3000) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
      timersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[9999] space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-green-600'
                : toast.type === 'error'
                ? 'bg-red-600'
                : toast.type === 'warning'
                ? 'bg-amber-600'
                : 'bg-blue-600'
            }`}
          >
            {toast.type === 'success' && <CheckCircle size={18} />}
            {(toast.type === 'error' || toast.type === 'warning') && (
              <AlertTriangle size={18} />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="ml-2 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const DEFAULT_STUDIO_STATE = {
  bgType: 'transparent',
  bgValue: '',
  format: 'webp',
  quality: 90,
  targetKb: '',
  resizeWidth: '',
  resizeHeight: '',
  shadowEnabled: false,
  shadowBlur: 20,
  shadowColor: '#000000',
  shadowOffsetX: 0,
  shadowOffsetY: 10,
  reflectionEnabled: false,
  reflectionOpacity: 0.3,
  backgroundBlur: 0,
  featherEdges: false,
  featherAmount: 3,
};

function BgRemover() {
  const { addToast } = useToast();

  const [files, setFiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [originalUrl, setOriginalUrl] = useState('');
  const [processedBlob, setProcessedBlob] = useState(null);
  const [finalPreviewUrl, setFinalPreviewUrl] = useState('');
  const [finalSizeInfo, setFinalSizeInfo] = useState(null);
  const [originalSizeInfo, setOriginalSizeInfo] = useState(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('');
  const abortRef = useRef(false);

  const [bgType, setBgType] = useState('transparent');
  const [bgValue, setBgValue] = useState('');
  const [format, setFormat] = useState('webp');
  const [quality, setQuality] = useState(90);
  const [targetKb, setTargetKb] = useState('');
  const [resizeWidth, setResizeWidth] = useState('');
  const [resizeHeight, setResizeHeight] = useState('');
  const [shadowEnabled, setShadowEnabled] = useState(false);
  const [shadowBlur, setShadowBlur] = useState(20);
  const [shadowColor, setShadowColor] = useState('#000000');
  const [shadowOffsetX, setShadowOffsetX] = useState(0);
  const [shadowOffsetY, setShadowOffsetY] = useState(10);
  const [reflectionEnabled, setReflectionEnabled] = useState(false);
  const [reflectionOpacity, setReflectionOpacity] = useState(0.3);
  const [backgroundBlur, setBackgroundBlur] = useState(0);
  const [featherEdges, setFeatherEdges] = useState(false);
  const [featherAmount, setFeatherAmount] = useState(3);

  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const [sliderPosition, setSliderPosition] = useState(50);
  const [savedPresets, setSavedPresets] = useState([]);

  const originalUrlRef = useRef('');
  const finalUrlRef = useRef('');
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);
  const skipNextHistoryPushRef = useRef(false);

  const revokeUrl = useCallback((ref) => {
    if (ref.current) {
      URL.revokeObjectURL(ref.current);
      ref.current = '';
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeUrl(originalUrlRef);
      revokeUrl(finalUrlRef);
    };
  }, [revokeUrl]);

  const applyStateFromHistory = useCallback((state) => {
    skipNextHistoryPushRef.current = true;
    setBgType(state.bgType);
    setBgValue(state.bgValue);
    setFormat(state.format);
    setQuality(state.quality);
    setTargetKb(state.targetKb);
    setResizeWidth(state.resizeWidth);
    setResizeHeight(state.resizeHeight);
    setShadowEnabled(state.shadowEnabled);
    setShadowBlur(state.shadowBlur);
    setShadowColor(state.shadowColor);
    setShadowOffsetX(state.shadowOffsetX);
    setShadowOffsetY(state.shadowOffsetY);
    setReflectionEnabled(state.reflectionEnabled);
    setReflectionOpacity(state.reflectionOpacity);
    setBackgroundBlur(state.backgroundBlur);
    setFeatherEdges(state.featherEdges);
    setFeatherAmount(state.featherAmount);
  }, []);

  const pushHistory = useCallback((stateObj) => {
    setHistory((prev) => {
      const nextHist = [...prev.slice(0, historyIndex + 1), stateObj].slice(-20);
      setHistoryIndex(nextHist.length - 1);
      return nextHist;
    });
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const targetIndex = historyIndex - 1;
      setHistoryIndex(targetIndex);
      applyStateFromHistory(history[targetIndex]);
    }
  }, [historyIndex, history, applyStateFromHistory]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const targetIndex = historyIndex + 1;
      setHistoryIndex(targetIndex);
      applyStateFromHistory(history[targetIndex]);
    }
  }, [historyIndex, history, applyStateFromHistory]);

  const processFile = useCallback(
    (file) => {
      if (!file) return;
      revokeUrl(originalUrlRef);
      revokeUrl(finalUrlRef);

      const url = URL.createObjectURL(file);
      originalUrlRef.current = url;
      setOriginalUrl(url);
      setOriginalSizeInfo((file.size / 1024).toFixed(2));
      setProcessedBlob(null);
      setFinalPreviewUrl('');
      setFinalSizeInfo(null);
      setSliderPosition(50);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      applyStateFromHistory(DEFAULT_STUDIO_STATE);
      setHistory([DEFAULT_STUDIO_STATE]);
      setHistoryIndex(0);
    },
    [revokeUrl, applyStateFromHistory]
  );

  const handleFileUpload = useCallback(
    (e) => {
      const selectedFiles = Array.from(e.target?.files || []);
      if (e.target && 'value' in e.target) {
        try {
          e.target.value = '';
        } catch {
          // Synthetic drop event
        }
      }
      if (selectedFiles.length === 0) return;

      const validFiles = selectedFiles.filter((f) => f.type.startsWith('image/'));
      if (validFiles.length !== selectedFiles.length) {
        addToast('Some files are not images and were skipped.', 'error');
      }
      if (validFiles.length === 0) {
        addToast('Please upload at least one valid image.', 'error');
        return;
      }

      if (
        validFiles.some(
          (f) => f.type === 'image/heic' || f.type === 'image/heif'
        )
      ) {
        addToast(
          'HEIC files may not decode in all browsers; PNG/JPEG is safest.',
          'warning'
        );
      }

      const wrapped = validFiles.map((f) => ({
        id: `${Date.now()}-${Math.random()}`,
        file: f,
      }));

      setFiles((prev) => {
        const wasEmpty = prev.length === 0;
        if (wasEmpty) {
          setCurrentIndex(0);
          processFile(validFiles[0]);
        } else {
          addToast(`${validFiles.length} file(s) added to queue.`, 'success');
        }
        return [...prev, ...wrapped];
      });
    },
    [addToast, processFile]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      const droppedFiles = e.dataTransfer?.files;
      if (droppedFiles && droppedFiles.length > 0) {
        handleFileUpload({ target: { files: droppedFiles } });
      }
    },
    [handleFileUpload]
  );

  useEffect(() => {
    const zone = dropZoneRef.current;
    if (!zone) return undefined;
    const prevent = (e) => e.preventDefault();
    zone.addEventListener('dragover', prevent);
    zone.addEventListener('drop', handleDrop);
    return () => {
      zone.removeEventListener('dragover', prevent);
      zone.removeEventListener('drop', handleDrop);
    };
  }, [handleDrop]);

  const clearQueue = () => {
    revokeUrl(originalUrlRef);
    revokeUrl(finalUrlRef);
    setFiles([]);
    setCurrentIndex(0);
    setOriginalUrl('');
    setProcessedBlob(null);
    setFinalPreviewUrl('');
    setFinalSizeInfo(null);
    setOriginalSizeInfo(null);
    setHistory([]);
    setHistoryIndex(-1);
  };

  const runAiRemoval = async () => {
    const currentItem = files[currentIndex];
    if (!currentItem || isProcessing) return;

    setIsProcessing(true);
    setProgress(0);
    setLoadingText('Loading AI Model (runs locally)...');
    abortRef.current = false;

    try {
      const config = {
        progress: (_key, current, total) => {
          if (abortRef.current || !total) return;
          const percent = Math.round((current / total) * 100);
          setProgress(percent);
          setLoadingText(`Removing Background: ${percent}%`);
        },
      };

      const resultBlob = await removeBackground(currentItem.file, config);
      if (abortRef.current) {
        addToast('Processing aborted.', 'info');
        return;
      }
      setProcessedBlob(resultBlob);
      addToast('Background removed successfully!', 'success');
    } catch (err) {
      console.error('BG Removal Error:', err);
      addToast(
        'Failed to remove background. Please try a different image.',
        'error'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const cancelProcessing = () => {
    abortRef.current = true;
    addToast('Cancellation requested...', 'info');
  };

  const getCanvasBlob = (canvas, mimeType, qual) =>
    new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), mimeType, qual / 100);
    });

  const applyEditsAndCompress = useCallback(async () => {
    if (!processedBlob) return;

    const fgObjectUrl = URL.createObjectURL(processedBlob);
    const img = new Image();
    img.src = fgObjectUrl;

    try {
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Failed to decode processed image.'));
      });

      const parsedW = parseInt(resizeWidth, 10);
      const parsedH = parseInt(resizeHeight, 10);
      let outWidth = img.width || 800;
      let outHeight = img.height || 800;

      if (parsedW > 0 && !(parsedH > 0)) {
        outWidth = parsedW;
        outHeight = Math.max(1, Math.round(img.height * (parsedW / img.width)));
      } else if (!(parsedW > 0) && parsedH > 0) {
        outHeight = parsedH;
        outWidth = Math.max(1, Math.round(img.width * (parsedH / img.height)));
      } else if (parsedW > 0 && parsedH > 0) {
        outWidth = parsedW;
        outHeight = parsedH;
      }

      const reflHeight = reflectionEnabled ? Math.floor(outHeight * 0.35) : 0;
      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight + reflHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const fgCanvas = document.createElement('canvas');
      fgCanvas.width = outWidth;
      fgCanvas.height = outHeight;
      const fgCtx = fgCanvas.getContext('2d');
      if (!fgCtx) return;
      fgCtx.drawImage(img, 0, 0, outWidth, outHeight);

      if (featherEdges && featherAmount > 0) {
        fgCtx.filter = `blur(${featherAmount}px)`;
        fgCtx.drawImage(fgCanvas, 0, 0);
        fgCtx.filter = 'none';
      }

      if (bgType === 'color' && bgValue) {
        ctx.fillStyle = bgValue;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (bgType === 'gradient' && Array.isArray(bgValue) && bgValue.length >= 2) {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, bgValue[0]);
        grad.addColorStop(1, bgValue[1]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (bgType === 'image' && typeof bgValue === 'string' && bgValue) {
        const bgImg = new Image();
        bgImg.crossOrigin = 'anonymous';
        bgImg.src = bgValue;
        const loaded = await new Promise((resolve) => {
          bgImg.onload = () => resolve(true);
          bgImg.onerror = () => resolve(false);
        });

        if (loaded && bgImg.width && bgImg.height) {
          if (backgroundBlur > 0) {
            ctx.filter = `blur(${backgroundBlur}px)`;
          }
          const canvasRatio = outWidth / outHeight;
          const imgRatio = bgImg.width / bgImg.height;
          let drawWidth;
          let drawHeight;
          let offsetX;
          let offsetY;

          if (canvasRatio > imgRatio) {
            drawWidth = outWidth;
            drawHeight = outWidth / imgRatio;
            offsetX = 0;
            offsetY = (outHeight - drawHeight) / 2;
          } else {
            drawHeight = outHeight;
            drawWidth = outHeight * imgRatio;
            offsetX = (outWidth - drawWidth) / 2;
            offsetY = 0;
          }
          ctx.drawImage(bgImg, offsetX, offsetY, drawWidth, drawHeight);
          ctx.filter = 'none';
        } else {
          addToast('Background image blocked by CORS; using transparent.', 'error');
        }
      }

      if (shadowEnabled) {
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetX = shadowOffsetX;
        ctx.shadowOffsetY = shadowOffsetY;
      }
      ctx.drawImage(fgCanvas, 0, 0);
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      if (reflectionEnabled && reflHeight > 0) {
        ctx.save();
        ctx.translate(0, outHeight * 2);
        ctx.scale(1, -1);
        ctx.globalAlpha = reflectionOpacity;
        ctx.drawImage(fgCanvas, 0, 0, outWidth, outHeight);
        ctx.restore();
        ctx.globalAlpha = 1;
      }

      const effectiveFormat = format === 'png' && targetKb ? 'webp' : format;
      const mimeType =
        effectiveFormat === 'png'
          ? 'image/png'
          : effectiveFormat === 'webp'
          ? 'image/webp'
          : 'image/jpeg';

      let finalResultBlob = null;
      const targetNum = Number(targetKb);

      if (targetNum > 0) {
        const targetBytes = targetNum * 1024;
        let minQ = 0.05;
        let maxQ = 1.0;
        let currentQ = 0.8;

        for (let i = 0; i < 8; i += 1) {
          finalResultBlob = await getCanvasBlob(canvas, mimeType, currentQ * 100);
          if (!finalResultBlob) break;
          if (finalResultBlob.size > targetBytes) maxQ = currentQ;
          else minQ = currentQ;
          currentQ = (minQ + maxQ) / 2;
        }
      } else {
        finalResultBlob = await getCanvasBlob(canvas, mimeType, quality);
      }

      if (!finalResultBlob) return;
      revokeUrl(finalUrlRef);
      const nextUrl = URL.createObjectURL(finalResultBlob);
      finalUrlRef.current = nextUrl;
      setFinalPreviewUrl(nextUrl);
      setFinalSizeInfo((finalResultBlob.size / 1024).toFixed(2));
    } finally {
      URL.revokeObjectURL(fgObjectUrl);
    }
  }, [
    processedBlob,
    bgType,
    bgValue,
    format,
    quality,
    targetKb,
    resizeWidth,
    resizeHeight,
    shadowEnabled,
    shadowBlur,
    shadowColor,
    shadowOffsetX,
    shadowOffsetY,
    reflectionEnabled,
    reflectionOpacity,
    backgroundBlur,
    featherEdges,
    featherAmount,
    addToast,
    revokeUrl,
  ]);

  useEffect(() => {
    if (!processedBlob || isProcessing) return undefined;

    if (skipNextHistoryPushRef.current) {
      skipNextHistoryPushRef.current = false;
    } else {
      pushHistory({
        bgType,
        bgValue,
        format,
        quality,
        targetKb,
        resizeWidth,
        resizeHeight,
        shadowEnabled,
        shadowBlur,
        shadowColor,
        shadowOffsetX,
        shadowOffsetY,
        reflectionEnabled,
        reflectionOpacity,
        backgroundBlur,
        featherEdges,
        featherAmount,
      });
    }

    const timer = setTimeout(() => {
      applyEditsAndCompress();
    }, 250);
    return () => clearTimeout(timer);
  }, [
    processedBlob,
    isProcessing,
    bgType,
    bgValue,
    format,
    quality,
    targetKb,
    resizeWidth,
    resizeHeight,
    shadowEnabled,
    shadowBlur,
    shadowColor,
    shadowOffsetX,
    shadowOffsetY,
    reflectionEnabled,
    reflectionOpacity,
    backgroundBlur,
    featherEdges,
    featherAmount,
    pushHistory,
    applyEditsAndCompress,
  ]);

  const handleDownload = useCallback(() => {
    if (!finalPreviewUrl) return;
    const ext = format === 'png' && targetKb ? 'webp' : format;
    const link = document.createElement('a');
    link.href = finalPreviewUrl;
    link.download = `MasterPdf_Studio_${Date.now()}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Download started!', 'success');
  }, [finalPreviewUrl, format, targetKb, addToast]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleDownload();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [undo, redo, handleDownload]);

  const savePreset = () => {
    const preset = {
      name: `Preset ${savedPresets.length + 1}`,
      bgType,
      bgValue,
      format,
      quality,
      targetKb,
      resizeWidth,
      resizeHeight,
      shadowEnabled,
      shadowBlur,
      shadowColor,
      shadowOffsetX,
      shadowOffsetY,
      reflectionEnabled,
      reflectionOpacity,
      backgroundBlur,
      featherEdges,
      featherAmount,
    };
    setSavedPresets((prev) => [...prev, preset]);
    addToast('Preset saved!', 'success');
  };

  const loadPreset = (preset) => {
    applyStateFromHistory(preset);
    addToast('Preset loaded!', 'success');
  };

  const handleZoomIn = () => setZoom((z) => Math.min(z * 1.2, 5));
  const handleZoomOut = () => setZoom((z) => Math.max(z / 1.2, 0.5));
  const handlePanStart = (e) => {
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };
  const handlePanMove = (e) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    dragStart.current = { x: e.clientX, y: e.clientY };
  };
  const handlePanEnd = () => {
    isDragging.current = false;
  };

  const nextImage = () => {
    if (currentIndex < files.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      processFile(files[nextIdx].file);
    }
  };
  const prevImage = () => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      setCurrentIndex(prevIdx);
      processFile(files[prevIdx].file);
    }
  };

  const activeGradientKey =
    bgType === 'gradient' && Array.isArray(bgValue) ? bgValue.join(',') : '';

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] overflow-x-hidden w-full">
      <Head>
        <title>Pro AI Background Remover | MasterPdf</title>
      </Head>
      <Navbar />

      <main className="flex-grow flex flex-col items-center p-4 sm:p-6 mt-16 mb-10 max-w-7xl mx-auto w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            Pro Background Studio
          </h1>
          <p className="text-gray-600">
            Remove background, apply wallpapers, and compress to exact KB.
          </p>
        </div>

        {files.length > 1 && (
          <div className="w-full mb-4 flex justify-center items-center gap-2">
            <button
              type="button"
              onClick={prevImage}
              className="p-2 rounded-full bg-gray-200 hover:bg-gray-300 disabled:opacity-40 cursor-pointer"
              disabled={currentIndex === 0}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-bold text-gray-700">
              Image {currentIndex + 1} of {files.length}
            </span>
            <button
              type="button"
              onClick={nextImage}
              className="p-2 rounded-full bg-gray-200 hover:bg-gray-300 disabled:opacity-40 cursor-pointer"
              disabled={currentIndex === files.length - 1}
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              onClick={clearQueue}
              className="ml-2 text-red-500 text-xs font-bold underline cursor-pointer"
            >
              Clear All
            </button>
          </div>
        )}

        <div className="w-full flex flex-col lg:flex-row gap-6">
          {/* LEFT: SLIDER VIEWER & WALLPAPERS */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex flex-col items-center justify-center min-h-[450px] relative">
              {!files.length ? (
                <div
                  ref={dropZoneRef}
                  className="flex flex-col items-center justify-center h-full w-full py-20 text-center border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="image-upload"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <UploadCloud size={48} className="text-gray-400 mb-4" />
                  <p className="text-gray-600 font-bold">Drag & Drop Image Here</p>
                  <p className="text-gray-400 text-sm mt-2">
                    or click to select (multiple allowed)
                  </p>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="image-upload"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-full flex justify-between items-center mb-4">
                    <h2 className="font-bold text-gray-800">Visual Studio</h2>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-sm text-blue-600 font-bold hover:underline cursor-pointer"
                      >
                        Add More
                      </button>
                      <button
                        type="button"
                        onClick={clearQueue}
                        className="text-sm text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>

                  {isProcessing ? (
                    <div className="flex-1 w-full flex flex-col items-center justify-center bg-gray-50 rounded-xl border p-10">
                      <RefreshCw
                        size={50}
                        className="text-blue-600 animate-spin mb-4"
                      />
                      <p className="font-bold text-gray-800 text-lg">{loadingText}</p>
                      <div className="w-full max-w-xs bg-gray-200 rounded-full h-3 mt-4">
                        <div
                          className="bg-blue-600 h-3 rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={cancelProcessing}
                        className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 cursor-pointer"
                      >
                        Cancel Processing
                      </button>
                    </div>
                  ) : !finalPreviewUrl ? (
                    <div className="relative w-full flex-1 flex flex-col items-center justify-center">
                      {originalUrl && (
                        <img
                          src={originalUrl}
                          alt="Original"
                          className="max-h-[400px] object-contain opacity-50 blur-[1px] rounded-xl"
                        />
                      )}
                      <button
                        type="button"
                        onClick={runAiRemoval}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white font-bold py-4 px-8 rounded-full shadow-2xl hover:bg-blue-700 flex items-center gap-3 hover:scale-105 transition cursor-pointer"
                      >
                        <Settings size={22} /> Start AI Engine
                      </button>
                    </div>
                  ) : (
                    <div
                      className="relative w-full max-w-2xl h-[400px] bg-gray-100 rounded-xl overflow-hidden shadow-inner group touch-none"
                      style={{
                        backgroundImage:
                          'url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAMElEQVQ4y2NgQAX8DIwg8n8QAwMMnBkYgAxi4yIokA1h4CKIIzYuAnKJAx8DDZwkAACAekM72iI2mAAAAABJRU5ErkJggg==")',
                        transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
                        cursor: isDragging.current ? 'grabbing' : 'grab',
                      }}
                      onMouseDown={handlePanStart}
                      onMouseMove={handlePanMove}
                      onMouseUp={handlePanEnd}
                      onMouseLeave={handlePanEnd}
                      onTouchStart={(e) => {
                        e.preventDefault();
                        handlePanStart({
                          clientX: e.touches[0].clientX,
                          clientY: e.touches[0].clientY,
                        });
                      }}
                      onTouchMove={(e) => {
                        e.preventDefault();
                        handlePanMove({
                          clientX: e.touches[0].clientX,
                          clientY: e.touches[0].clientY,
                        });
                      }}
                      onTouchEnd={handlePanEnd}
                    >
                      <img
                        src={finalPreviewUrl}
                        alt="Processed"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                        draggable="false"
                      />

                      <div
                        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
                        style={{
                          clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`,
                        }}
                      >
                        <div className="absolute inset-0 bg-white" />
                        <img
                          src={originalUrl}
                          alt="Original"
                          className="absolute inset-0 w-full h-full object-contain"
                          draggable="false"
                        />
                      </div>

                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={sliderPosition}
                        onChange={(e) => setSliderPosition(Number(e.target.value))}
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                      />

                      <div
                        className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-10 flex flex-col justify-center items-center pointer-events-none"
                        style={{ left: `calc(${sliderPosition}% - 2px)` }}
                      >
                        <div className="w-8 h-8 bg-white text-gray-800 rounded-full shadow-lg flex items-center justify-center border border-gray-200">
                          <ChevronLeft size={14} className="-mr-1" />
                          <ChevronRight size={14} />
                        </div>
                      </div>

                      <span className="absolute bottom-3 left-3 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded">
                        Original
                      </span>
                      <span className="absolute bottom-3 right-3 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded">
                        Removed
                      </span>

                      <div className="absolute top-3 right-3 flex flex-col gap-2 z-20">
                        <button
                          type="button"
                          onClick={handleZoomIn}
                          aria-label="Zoom in"
                          className="p-2 bg-white rounded-full shadow hover:bg-gray-100 cursor-pointer"
                        >
                          <ZoomIn size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={handleZoomOut}
                          aria-label="Zoom out"
                          className="p-2 bg-white rounded-full shadow hover:bg-gray-100 cursor-pointer"
                        >
                          <ZoomOut size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setZoom(1);
                            setPan({ x: 0, y: 0 });
                          }}
                          aria-label="Reset view"
                          className="p-2 bg-white rounded-full shadow hover:bg-gray-100 cursor-pointer"
                        >
                          <Move size={18} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Wallpaper Gallery */}
            <div
              className={`bg-white border border-gray-200 rounded-2xl shadow-sm p-5 transition-opacity ${
                !processedBlob ? 'opacity-40 pointer-events-none' : ''
              }`}
            >
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                <ImagePlus size={16} /> Instant Backgrounds
              </h3>
              <div className="flex gap-3 overflow-x-auto pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setBgType('transparent');
                    setBgValue('');
                  }}
                  className={`flex-shrink-0 w-20 h-16 rounded-xl border-2 overflow-hidden flex items-center justify-center cursor-pointer ${
                    bgType === 'transparent'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                  }`}
                >
                  <span className="bg-white/80 text-[10px] font-bold px-1 rounded shadow-sm">
                    None
                  </span>
                </button>

                {PRESET_BGS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => {
                      setBgType('image');
                      setBgValue(bg.url);
                    }}
                    className={`flex-shrink-0 w-24 h-16 rounded-xl border-2 overflow-hidden relative group cursor-pointer ${
                      bgType === 'image' && bgValue === bg.url
                        ? 'border-blue-600 shadow-md'
                        : 'border-transparent hover:scale-105 transition'
                    }`}
                  >
                    <img
                      src={bg.url}
                      className="w-full h-full object-cover"
                      alt={bg.name}
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      <span className="text-white text-[9px] font-bold text-center px-1">
                        {bg.name}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <h4 className="text-xs font-bold text-gray-600 mt-4 mb-2">
                Gradient Backgrounds
              </h4>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {PRESET_GRADIENTS.map((grad) => (
                  <button
                    key={grad.id}
                    type="button"
                    onClick={() => {
                      setBgType('gradient');
                      setBgValue(grad.colors);
                    }}
                    className={`flex-shrink-0 w-24 h-16 rounded-xl border-2 overflow-hidden relative group cursor-pointer ${
                      activeGradientKey === grad.colors.join(',')
                        ? 'border-blue-600 shadow-md'
                        : 'border-transparent hover:scale-105 transition'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${grad.colors[0]} 0%, ${grad.colors[1]} 100%)`,
                    }}
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-white text-[9px] font-bold text-center px-1 drop-shadow">
                        {grad.name}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: CONTROLS */}
          <div className="w-full lg:w-80 bg-white border border-gray-200 rounded-2xl shadow-sm p-6 h-fit">
            <h2 className="font-bold text-lg mb-6 flex items-center gap-2 border-b pb-3">
              <Settings size={20} /> Output Tuning
            </h2>

            <div
              className={`space-y-6 ${
                !processedBlob ? 'opacity-40 pointer-events-none' : ''
              }`}
            >
              <div>
                <label className="flex text-sm font-bold text-gray-700 mb-2 items-center gap-2">
                  <Palette size={16} /> Solid Color / Gradient
                </label>
                <div className="relative w-full">
                  <input
                    type="color"
                    value={bgType === 'color' && typeof bgValue === 'string' ? bgValue : '#ffffff'}
                    onChange={(e) => {
                      setBgType('color');
                      setBgValue(e.target.value);
                    }}
                    className="absolute w-full h-full opacity-0 cursor-pointer"
                  />
                  <div
                    className={`w-full h-12 rounded-lg border-2 shadow-sm flex items-center justify-center font-mono text-sm font-bold transition-all ${
                      bgType === 'color'
                        ? 'border-blue-600'
                        : 'border-gray-200 bg-white'
                    }`}
                    style={{
                      backgroundColor:
                        bgType === 'color' && typeof bgValue === 'string'
                          ? bgValue
                          : '#fff',
                      color:
                        bgType === 'color' && bgValue !== '#ffffff'
                          ? '#fff'
                          : '#475569',
                    }}
                  >
                    {bgType === 'color' && typeof bgValue === 'string'
                      ? bgValue.toUpperCase()
                      : 'Pick Custom Color'}
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBgType('gradient');
                      if (!Array.isArray(bgValue)) {
                        setBgValue(PRESET_GRADIENTS[0].colors);
                      }
                    }}
                    className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-100 cursor-pointer"
                  >
                    Use Gradient
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgType('transparent');
                      setBgValue('');
                    }}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200 cursor-pointer"
                  >
                    Transparent
                  </button>
                </div>
              </div>

              <div>
                <label className="flex text-sm font-bold text-gray-700 mb-2 items-center gap-2">
                  <FileDigit size={16} /> Output Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="webp">WEBP (Best quality & transparency)</option>
                  <option value="png">PNG (Lossless size)</option>
                  <option value="jpeg">JPEG (No transparency)</option>
                </select>
                {format === 'jpeg' && bgType === 'transparent' && (
                  <p className="text-[10px] text-orange-500 mt-1 flex items-center gap-1 font-bold">
                    <AlertTriangle size={10} /> JPEG makes transparent areas white.
                  </p>
                )}
              </div>

              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                <label className="flex text-sm font-bold text-indigo-900 mb-2">
                  Target Size in KB (Optional)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 15, 50, 100"
                  value={targetKb}
                  onChange={(e) => setTargetKb(e.target.value)}
                  className="w-full p-2 border border-indigo-200 rounded-lg text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 placeholder-indigo-300"
                />
                <p className="text-[10px] text-indigo-700 mt-2 font-medium">
                  Uses binary-search quality tuning to approximate your target KB.
                </p>
              </div>

              <div className={`pt-2 ${targetKb ? 'opacity-30' : ''}`}>
                <label className="flex justify-between text-sm font-bold text-gray-700 mb-2">
                  <span className="flex items-center gap-2">
                    <Sliders size={16} /> Manual Quality
                  </span>
                  <span className="text-blue-600 bg-blue-50 px-2 rounded">
                    {quality}%
                  </span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  disabled={targetKb !== ''}
                  className="w-full accent-blue-600 h-2 bg-gray-200 rounded-lg cursor-pointer"
                />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <label className="flex text-sm font-bold text-gray-700 mb-2 items-center gap-2">
                  <Layers size={16} /> Resize Output (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="Width"
                    value={resizeWidth}
                    onChange={(e) => setResizeWidth(e.target.value)}
                    className="w-1/2 p-2 border rounded-lg text-sm"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Height"
                    value={resizeHeight}
                    onChange={(e) => setResizeHeight(e.target.value)}
                    className="w-1/2 p-2 border rounded-lg text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResizeWidth('');
                    setResizeHeight('');
                  }}
                  className="mt-1 text-xs text-gray-500 hover:text-red-500 font-bold cursor-pointer"
                >
                  Clear
                </button>
              </div>

              <div className="border-t border-gray-200 pt-4 space-y-4">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Wand2 size={16} /> Effects
                </h3>
                <label className="flex items-center justify-between text-sm">
                  <span>Drop Shadow</span>
                  <input
                    type="checkbox"
                    checked={shadowEnabled}
                    onChange={(e) => setShadowEnabled(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
                {shadowEnabled && (
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={shadowColor}
                      onChange={(e) => setShadowColor(e.target.value)}
                      className="w-8 h-8 border rounded"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={shadowBlur}
                      onChange={(e) => setShadowBlur(Number(e.target.value))}
                      className="w-20 p-1 border rounded text-sm"
                      title="Blur"
                    />
                    <input
                      type="number"
                      min="-50"
                      max="50"
                      value={shadowOffsetX}
                      onChange={(e) => setShadowOffsetX(Number(e.target.value))}
                      className="w-16 p-1 border rounded text-sm"
                      title="Offset X"
                    />
                    <input
                      type="number"
                      min="-50"
                      max="50"
                      value={shadowOffsetY}
                      onChange={(e) => setShadowOffsetY(Number(e.target.value))}
                      className="w-16 p-1 border rounded text-sm"
                      title="Offset Y"
                    />
                  </div>
                )}
                <label className="flex items-center justify-between text-sm">
                  <span>Reflection</span>
                  <input
                    type="checkbox"
                    checked={reflectionEnabled}
                    onChange={(e) => setReflectionEnabled(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
                {reflectionEnabled && (
                  <div>
                    <label className="text-xs text-gray-600">
                      Opacity: {Math.round(reflectionOpacity * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={reflectionOpacity}
                      onChange={(e) => setReflectionOpacity(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>
                )}
                <label className="flex items-center justify-between text-sm">
                  <span>Background Blur</span>
                  <input
                    type="checkbox"
                    checked={backgroundBlur > 0}
                    onChange={(e) => setBackgroundBlur(e.target.checked ? 5 : 0)}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
                {backgroundBlur > 0 && (
                  <input
                    type="range"
                    min="0"
                    max="20"
                    value={backgroundBlur}
                    onChange={(e) => setBackgroundBlur(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                )}
                <label className="flex items-center justify-between text-sm">
                  <span>Feather Edges</span>
                  <input
                    type="checkbox"
                    checked={featherEdges}
                    onChange={(e) => setFeatherEdges(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
                {featherEdges && (
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={featherAmount}
                    onChange={(e) => setFeatherAmount(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                )}
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Save size={16} /> Presets
                  </h3>
                  <button
                    type="button"
                    onClick={savePreset}
                    className="text-xs bg-blue-600 text-white px-2 py-1 rounded font-bold hover:bg-blue-700 cursor-pointer"
                  >
                    Save Current
                  </button>
                </div>
                {savedPresets.length > 0 ? (
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {savedPresets.map((preset, idx) => (
                      <div
                        key={`${preset.name}-${idx}`}
                        className="flex justify-between items-center bg-gray-50 p-2 rounded-lg"
                      >
                        <span className="text-xs font-bold">{preset.name}</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => loadPreset(preset)}
                            className="text-xs text-blue-600 hover:underline cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSavedPresets((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="text-xs text-red-500 hover:underline cursor-pointer"
                          >
                            Del
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">No presets saved yet.</p>
                )}
              </div>

              <div className="border-t border-gray-200 pt-4 flex gap-2">
                <button
                  type="button"
                  onClick={undo}
                  disabled={historyIndex <= 0}
                  className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                >
                  <Undo size={16} className="inline mr-1" /> Undo
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={historyIndex >= history.length - 1}
                  className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                >
                  <Redo size={16} className="inline mr-1" /> Redo
                </button>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center bg-green-50 px-3 py-2 rounded-lg border border-green-100">
                  <span className="text-xs font-bold text-green-800">
                    Original: {originalSizeInfo || '0.00'} KB
                  </span>
                  <span className="text-xs font-bold text-green-800">
                    Final: {finalSizeInfo || '0.00'} KB
                  </span>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-5 mt-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!finalPreviewUrl}
                  className="w-full bg-[#2563EB] hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold py-4 rounded-xl shadow-[0_4px_15px_rgba(37,99,235,0.3)] transition flex justify-center items-center gap-2 cursor-pointer"
                >
                  <Download size={20} /> Download Result
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function AppWrapper() {
  return (
    <ToastProvider>
      <BgRemover />
    </ToastProvider>
  );
}
