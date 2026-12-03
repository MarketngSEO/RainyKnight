import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { ATLAS_PLATES } from '../data/townData';

export const ArtAtlasView: React.FC = () => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl text-balance">
          Pixel Art Scenes & Sprite Reference Atlas
        </h1>
        <p className="text-sm leading-relaxed text-slate-400">
          Master street environments, the six unlit foreground shelters, and character pose sheets
          guiding the Duskwater simulator.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {ATLAS_PLATES.map((plate) => {
          const isBroken = failedImages[plate.id];
          return (
            <article
              key={plate.id}
              className="overflow-hidden rounded-xl border border-slate-800 bg-[#111824] flex flex-col"
            >
              <div className="relative aspect-video w-full bg-[#090D14] border-b border-slate-800">
                {!isBroken ? (
                  <img
                    src={plate.imagePath}
                    alt={plate.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [plate.id]: true,
                      }))
                    }
                    className="h-full w-full object-cover pixelated"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-900 to-[#0B1018] p-6 text-center">
                    <ImageIcon className="h-8 w-8 text-slate-600" />
                    <span className="text-sm font-medium text-slate-300">{plate.title}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-3 p-5">
                <div>
                  <div className="text-xs text-amber-400/90">{plate.subtitle}</div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-100">{plate.title}</h2>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-400">
                  {plate.details.map((line) => (
                    <li key={line} className="leading-snug">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
