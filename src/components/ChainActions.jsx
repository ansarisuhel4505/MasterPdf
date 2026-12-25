import React, { useState } from 'react';
import { useRouter } from 'next/router';
import {
  Minimize2,
  FileSignature,
  Lock,
  Type,
  PenTool,
  Crop,
  Layers,
  Sparkles,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { saveChainFile } from '../lib/toolChain';

const NEXT_STEPS = [
  { id: 'compress-pdf', href: '/compress-pdf', label: 'Compress', icon: Minimize2, color: 'text-green-600' },
  { id: 'sign-pdf', href: '/sign-pdf', label: 'Sign PDF', icon: FileSignature, color: 'text-blue-700' },
  { id: 'edit-pdf', href: '/edit-pdf', label: 'Edit PDF', icon: PenTool, color: 'text-red-500' },
  { id: 'watermark', href: '/watermark', label: 'Watermark', icon: Type, color: 'text-pink-600' },
  { id: 'protect-pdf', href: '/protect-pdf', label: 'Protect', icon: Lock, color: 'text-blue-800' },
  { id: 'crop-pdf', href: '/crop-pdf', label: 'Crop', icon: Crop, color: 'text-pink-500' },
  { id: 'organize-pdf', href: '/organize-pdf', label: 'Organize', icon: Layers, color: 'text-orange-600' },
  { id: 'ai-summarizer', href: '/ai-summarizer', label: 'AI Study Pack', icon: Sparkles, color: 'text-indigo-600' },
];

export default function ChainActions({
  fileBlob = null,
  fileUrl = '',
  fileName = 'MasterPdf_Document.pdf',
  currentTool = '',
}) {
  const router = useRouter();
  const [loadingTarget, setLoadingTarget] = useState('');
  const [chainError, setChainError] = useState('');

  if (!fileBlob && !fileUrl) return null;

  const actions = NEXT_STEPS.filter((step) => step.id !== currentTool).slice(0, 6);

  const handleChain = async (target) => {
    if (loadingTarget) return;
    setLoadingTarget(target.id);
    setChainError('');

    try {
      let blobToStore = fileBlob;
      if (!blobToStore && fileUrl) {
        const res = await fetch(fileUrl);
        if (!res.ok) throw new Error('Could not read output file for chaining.');
        blobToStore = await res.blob();
      }
      if (!blobToStore) throw new Error('Output file unavailable.');

      await saveChainFile(blobToStore, fileName, currentTool);
      router.push(`${target.href}?chain=1`);
    } catch (err) {
      console.error('[ChainActions]', err);
      setChainError('Could not pass file automatically. Download it and open the next tool.');
      setLoadingTarget('');
    }
  };

  return (
    <div className="pt-3 mt-3 border-t border-green-200/80 space-y-2">
      <p className="text-[11px] font-bold uppercase tracking-wider text-green-900 flex items-center gap-1">
        Continue to Next Tool <ArrowRight size={12} />
      </p>
      <div className="flex flex-wrap gap-1.5">
        {actions.map((step) => {
          const Icon = step.icon;
          const busy = loadingTarget === step.id;
          return (
            <button
              key={step.id}
              type="button"
              disabled={Boolean(loadingTarget)}
              onClick={() => handleChain(step)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-200 hover:border-[#E5322D] text-gray-800 text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
            >
              {busy ? (
                <Loader2 size={13} className="animate-spin text-[#E5322D]" />
              ) : (
                <Icon size={13} className={step.color} />
              )}
              <span>{step.label}</span>
            </button>
          );
        })}
      </div>
      {chainError && (
        <p className="text-[11px] text-red-600 font-semibold">{chainError}</p>
      )}
    </div>
  );
}
