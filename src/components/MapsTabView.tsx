import React from 'react';
import { ArrowRight, Coffee, MapPin, Train } from 'lucide-react';
import { TOWNS } from '../data/townData';
import type { TownId } from '../types/simulator';

interface MapsTabViewProps {
  activeTownId: TownId;
  onSelectMap: (townId: TownId) => void;
}

const ALL_TOWNS = Object.values(TOWNS);
const COFFEE_TOWNS = ALL_TOWNS.filter((t) => t.hasCoffeeShop);
const STATION_TOWNS = ALL_TOWNS.filter((t) => !t.hasCoffeeShop);

export const MapsTabView: React.FC<MapsTabViewProps> = ({ activeTownId, onSelectMap }) => {
  return (
    <div className="space-y-10">
      <div className="max-w-3xl space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl text-balance">
          Separate Rainy Town Maps & Hideouts
        </h1>
        <p className="text-sm leading-relaxed text-slate-400">
          Every map maintains its own separate cast, street weather state, and unique unlit shelters.
          Switch between Coffee Shop districts and standalone Train Station districts with no café.
        </p>
      </div>

      {/* Group 1: Train Station Districts (No Coffee Shop) */}
      <section aria-labelledby="station-maps-heading" className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Train className="h-4 w-4 text-sky-400" />
            <h2 id="station-maps-heading" className="text-base font-semibold text-slate-100">
              Train Station Districts · No Coffee Shop
            </h2>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">
            {STATION_TOWNS.length} standalone maps
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STATION_TOWNS.map((t) => {
            const isActive = t.id === activeTownId;
            return (
              <article
                key={t.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isActive
                    ? 'border-sky-400/70 bg-[#111A28]'
                    : 'border-slate-800 bg-[#111824] hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div
                    className="h-2.5 w-full rounded-sm border border-slate-800/80"
                    style={{
                      background: `linear-gradient(90deg, ${t.skyTop} 0%, ${t.skyMid} 45%, ${t.skyHorizon} 100%)`,
                    }}
                  />

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular text-xs text-sky-400">
                        {t.timeLabel} · {t.trainStationName ?? 'Train Station'}
                      </div>
                      <h3 className="mt-1 text-lg font-semibold text-slate-100">{t.name}</h3>
                    </div>
                    {isActive && (
                      <span className="text-xs font-semibold text-sky-300 shrink-0">Active</span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400">{t.subtitle}</p>

                  <div className="border-t border-slate-800/80 pt-3">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Unique Shelters & Hideouts ({t.shelters.length})
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
                      {t.shelters.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{s.name}</span>
                          <span className="font-mono-tabular text-slate-500 shrink-0">
                            cap {s.capacity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectMap(t.id)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      : 'border border-slate-700 bg-[#0B1018] text-slate-200 hover:border-sky-400/60 hover:text-sky-200'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{isActive ? 'Return to This Map' : 'Switch to Map'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Group 2: Coffee Shop Towns */}
      <section aria-labelledby="coffee-maps-heading" className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Coffee className="h-4 w-4 text-amber-400" />
            <h2 id="coffee-maps-heading" className="text-base font-semibold text-slate-100">
              Coffee Shop Towns
            </h2>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">
            {COFFEE_TOWNS.length} standalone maps
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COFFEE_TOWNS.map((t) => {
            const isActive = t.id === activeTownId;
            return (
              <article
                key={t.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isActive
                    ? 'border-amber-500/70 bg-[#161B26]'
                    : 'border-slate-800 bg-[#111824] hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div
                    className="h-2.5 w-full rounded-sm border border-slate-800/80"
                    style={{
                      background: `linear-gradient(90deg, ${t.skyTop} 0%, ${t.skyMid} 45%, ${t.skyHorizon} 100%)`,
                    }}
                  />

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular text-xs text-amber-400">
                        {t.timeLabel} · {t.coffeeShopName}
                      </div>
                      <h3 className="mt-1 text-lg font-semibold text-slate-100">{t.name}</h3>
                    </div>
                    {isActive && (
                      <span className="text-xs font-semibold text-amber-300 shrink-0">Active</span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400">{t.subtitle}</p>

                  <div className="border-t border-slate-800/80 pt-3">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Unique Shelters & Hideouts ({t.shelters.length})
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
                      {t.shelters.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{s.name}</span>
                          <span className="font-mono-tabular text-slate-500 shrink-0">
                            cap {s.capacity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectMap(t.id)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'border border-slate-700 bg-[#0B1018] text-slate-200 hover:border-amber-500/60 hover:text-amber-200'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{isActive ? 'Return to This Map' : 'Switch to Map'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
