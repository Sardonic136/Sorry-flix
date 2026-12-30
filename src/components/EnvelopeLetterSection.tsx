import { useState } from 'react';
import { ArrowRight, Edit3, MailOpen, RotateCcw } from 'lucide-react';
import type { LetterContent } from '../types/sorryflix';
import { PetalCanvas } from './PetalCanvas';

interface EnvelopeLetterSectionProps {
  letter: LetterContent;
  btsInvitation: {
    heading: string;
    subtitle: string;
    note: string;
    ctaLabel: string;
  };
  onEnterBts: () => void;
  onEditLetter: () => void;
}

type EnvelopePhase = 'closed' | 'opening' | 'open';

export function EnvelopeLetterSection({
  letter,
  btsInvitation,
  onEnterBts,
  onEditLetter,
}: EnvelopeLetterSectionProps) {
  const [phase1, setPhase1] = useState<EnvelopePhase>('closed');
  const [phase2, setPhase2] = useState<EnvelopePhase>('closed');
  const [burst, setBurst] = useState(0);

  const openFirstEnvelope = () => {
    if (phase1 !== 'closed') return;
    setPhase1('opening');
    setBurst((n) => n + 1);
    window.setTimeout(() => {
      setPhase1('open');
    }, 950);
  };

  const resetFirstEnvelope = () => {
    setPhase1('closed');
  };

  const openSecondEnvelope = () => {
    if (phase2 !== 'closed') return;
    setPhase2('opening');
    setBurst((n) => n + 1);
    window.setTimeout(() => {
      setPhase2('open');
    }, 900);
  };

  return (
    <section
      id="letters"
      aria-label="Personal letter and behind-the-scenes invitation"
      className="relative py-24 sm:py-32 px-5 sm:px-8 lg:px-12 border-t border-[#f5efe6]/8 overflow-hidden"
    >
      <PetalCanvas
        mode="ambient"
        density={8}
        burstTrigger={burst}
        className="absolute inset-0 w-full h-full"
      />

      <div className="relative z-10 max-w-[1180px] mx-auto space-y-28 sm:space-y-36">
        {/* ENVELOPE 1: Deep Burgundy Final Apology Letter */}
        <div className="text-center">
          <p className="text-xs tracking-[0.22em] text-[#d4b584] uppercase">
            After the Final Episode
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-5xl text-[#f5efe6] font-medium">
            A Letter for Bujji
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#c8bfb2] max-w-xl mx-auto">
            Click the burgundy envelope to break the wax seal and unfold the letter. Take your time reading.
          </p>

          <div className="mt-12 sm:mt-14 envelope-stage flex flex-col items-center">
            {phase1 !== 'open' ? (
              <button
                type="button"
                onClick={openFirstEnvelope}
                aria-label="Open the burgundy apology letter envelope"
                className="group relative w-full max-w-[440px] aspect-[16/10] cursor-pointer focus-visible:ring-2 focus-visible:ring-[#d4b584] rounded-sm"
              >
                {/* Drop shadow */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-x-4 -bottom-4 h-12 rounded-full bg-black/55 blur-xl"
                />

                {/* Envelope back body */}
                <div className="absolute inset-0 rounded-sm bg-[#3a0d19] envelope-paper-texture border border-[#d4b584]/25 shadow-2xl overflow-hidden">
                  {/* Inner gold foil lining visible when flap lifts */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded-[2px] border border-[#d4b584]/25 bg-gradient-to-b from-[#2b0912] to-[#1a050b]"
                  />

                  {/* Emerging letter sheet */}
                  <div
                    className={`absolute left-6 right-6 bottom-3 h-[84%] rounded-[2px] letter-paper-texture border border-[#d4b584]/40 shadow-lg px-6 py-5 text-left transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      phase1 === 'opening' ? '-translate-y-[54%]' : 'translate-y-0'
                    }`}
                  >
                    <p className="font-display italic text-base text-[#4a1220]">
                      {letter.salutation}
                    </p>
                    <p className="mt-2 text-xs text-[#3b302a] leading-relaxed line-clamp-3">
                      {letter.paragraphs[0]}
                    </p>
                  </div>

                  {/* Side & bottom triangular envelope pockets (SVG for razor-sharp fold shadows) */}
                  <svg
                    viewBox="0 0 440 275"
                    className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    aria-hidden="true"
                  >
                    <polygon points="0,0 220,148 0,275" fill="#4f1222" />
                    <polygon points="440,0 220,148 440,275" fill="#47101f" />
                    <polygon points="0,275 220,136 440,275" fill="#5b1527" />
                    <polyline
                      points="0,275 220,136 440,275"
                      fill="none"
                      stroke="#d4b584"
                      strokeOpacity="0.28"
                      strokeWidth="1"
                    />
                  </svg>
                </div>

                {/* Top hinged flap */}
                <div
                  className={`envelope-flap absolute inset-x-0 top-0 h-[56%] z-20 ${
                    phase1 === 'opening' ? 'envelope-flap-open' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 440 156"
                    className="w-full h-full drop-shadow-md"
                    aria-hidden="true"
                  >
                    <polygon points="0,0 440,0 220,152" fill="#6a1a2e" />
                    <polyline
                      points="0,0 220,152 440,0"
                      fill="none"
                      stroke="#d4b584"
                      strokeOpacity="0.4"
                      strokeWidth="1.2"
                    />
                  </svg>

                  {/* Champagne-gold wax seal emblem */}
                  <div
                    className={`absolute left-1/2 -bottom-6 -translate-x-1/2 w-14 h-14 rounded-full bg-gradient-to-br from-[#e6cfa7] via-[#c7a065] to-[#7c5c2e] border-2 border-[#f5efe6]/40 shadow-xl flex items-center justify-center transition-all duration-300 ${
                      phase1 === 'opening'
                        ? 'opacity-0 scale-75'
                        : 'group-hover:scale-105'
                    }`}
                  >
                    <span className="font-display text-lg font-semibold text-[#2d0a13] tracking-tight">
                      B
                    </span>
                  </div>
                </div>

                <span className="sr-only">Open Letter</span>
              </button>
            ) : (
              /* Unfolded cotton apology letter */
              <article
                data-testid="opened-final-letter"
                className="w-full max-w-[740px] letter-paper-texture text-[#241b17] rounded-sm border border-[#d4b584]/55 shadow-2xl px-7 py-10 sm:px-14 sm:py-14 text-left animate-letter-reveal"
              >
                <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#4a1220]/15">
                  <div>
                    <p className="text-[11px] tracking-[0.22em] text-[#6e1b2f] uppercase">
                      Personal Letter
                    </p>
                    <h3 className="mt-2 font-display text-2xl sm:text-3xl text-[#2d0c15] font-medium">
                      {letter.heading}
                    </h3>
                  </div>
                  <MailOpen className="w-5 h-5 text-[#6e1b2f] shrink-0 mt-1" />
                </div>

                <div className="mt-8 space-y-5 font-display text-[17px] sm:text-[19px] leading-[1.78] text-[#2a201c]">
                  <p className="italic text-[#4a1220] text-xl">{letter.salutation}</p>
                  {letter.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                  <div className="pt-4">
                    <p className="text-[#4b3e37]">{letter.closing}</p>
                    <p className="mt-1 text-2xl font-medium text-[#4a1220]">
                      {letter.signature}
                    </p>
                  </div>
                </div>

                {letter.postscript && (
                  <p className="mt-8 pt-6 border-t border-[#4a1220]/15 text-xs sm:text-sm text-[#574a43] italic">
                    P.S. {letter.postscript}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#4a1220]/10">
                  <button
                    type="button"
                    onClick={resetFirstEnvelope}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e1b2f] hover:text-[#2d0c15] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Fold back into envelope</span>
                  </button>
                  <button
                    type="button"
                    onClick={onEditLetter}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#574a43] hover:text-[#2d0c15] transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit letter in Studio</span>
                  </button>
                </div>
              </article>
            )}

            {phase1 === 'closed' && (
              <p className="mt-10 text-xs text-[#8f8679] tracking-wide">
                Tap the wax seal to open
              </p>
            )}
          </div>
        </div>

        {/* Hairline divider between envelopes */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#f5efe6]/12 to-transparent" />

        {/* ENVELOPE 2: Distinct Midnight Charcoal & Ivory Embossed BTS Envelope */}
        <div className="text-center">
          <p className="text-xs tracking-[0.22em] text-[#c8bfb2] uppercase">
            One Last Door
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl text-[#f5efe6] font-medium">
            {btsInvitation.heading}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#c8bfb2] max-w-xl mx-auto">
            {btsInvitation.subtitle}
          </p>

          <div className="mt-12 envelope-stage flex flex-col items-center">
            {phase2 !== 'open' ? (
              <button
                type="button"
                onClick={openSecondEnvelope}
                aria-label="Open the charcoal behind-the-scenes invitation envelope"
                className="group relative w-full max-w-[420px] aspect-[16/10] cursor-pointer focus-visible:ring-2 focus-visible:ring-[#d4b584] rounded-sm"
              >
                <div
                  aria-hidden="true"
                  className="absolute -inset-x-4 -bottom-4 h-12 rounded-full bg-black/60 blur-xl"
                />

                {/* Envelope back body — distinct cool slate/charcoal linen aesthetic */}
                <div className="absolute inset-0 rounded-sm bg-[#1a1a1f] border border-[#f5efe6]/20 shadow-2xl overflow-hidden">
                  {/* Emerging ivory invitation card */}
                  <div
                    className={`absolute left-6 right-6 bottom-3 h-[84%] rounded-[2px] bg-[#ebe4d7] text-[#1c1a1c] border border-[#d4b584]/45 shadow-lg px-6 py-5 text-center flex flex-col justify-center transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      phase2 === 'opening' ? '-translate-y-[52%]' : 'translate-y-0'
                    }`}
                  >
                    <p className="text-[11px] tracking-[0.22em] text-[#6e1b2f] uppercase">
                      Private Invitation
                    </p>
                    <p className="mt-2 font-display text-lg text-[#141316]">
                      Behind the Scenes Reel
                    </p>
                  </div>

                  <svg
                    viewBox="0 0 420 262"
                    className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    aria-hidden="true"
                  >
                    <polygon points="0,0 210,140 0,262" fill="#212026" />
                    <polygon points="420,0 210,140 420,262" fill="#1d1c22" />
                    <polygon points="0,262 210,130 420,262" fill="#26252c" />
                    <line x1="0" y1="262" x2="210" y2="130" stroke="#f5efe6" strokeOpacity="0.16" />
                    <line x1="420" y1="262" x2="210" y2="130" stroke="#f5efe6" strokeOpacity="0.16" />
                  </svg>
                </div>

                {/* Hinged charcoal flap */}
                <div
                  className={`envelope-flap absolute inset-x-0 top-0 h-[56%] z-20 ${
                    phase2 === 'opening' ? 'envelope-flap-open' : ''
                  }`}
                >
                  <svg viewBox="0 0 420 148" className="w-full h-full drop-shadow-md" aria-hidden="true">
                    <polygon points="0,0 420,0 210,144" fill="#2e2d35" />
                    <polyline
                      points="0,0 210,144 420,0"
                      fill="none"
                      stroke="#d4b584"
                      strokeOpacity="0.32"
                      strokeWidth="1.2"
                    />
                  </svg>

                  {/* Distinct embossed ivory seal */}
                  <div
                    className={`absolute left-1/2 -bottom-6 -translate-x-1/2 w-13 h-13 rounded-full bg-gradient-to-br from-[#f5efe6] via-[#ded4c3] to-[#a99c89] border-2 border-[#09090b]/30 shadow-xl flex items-center justify-center transition-all duration-300 ${
                      phase2 === 'opening'
                        ? 'opacity-0 scale-75'
                        : 'group-hover:scale-105'
                    }`}
                  >
                    <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-[#1d1b20]">
                      BTS
                    </span>
                  </div>
                </div>
              </button>
            ) : (
              <div
                data-testid="opened-bts-invitation"
                className="w-full max-w-[540px] bg-[#141316] border border-[#d4b584]/35 rounded-sm px-8 py-10 text-center shadow-2xl animate-letter-reveal"
              >
                <p className="text-[11px] tracking-[0.24em] text-[#d4b584] uppercase">
                  Invitation Opened
                </p>
                <h3 className="mt-3 font-display text-2xl sm:text-3xl text-[#f5efe6]">
                  {btsInvitation.heading}
                </h3>
                <p className="mt-4 text-sm sm:text-base text-[#c8bfb2] leading-relaxed">
                  {btsInvitation.note}
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onEnterBts}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#09090b] bg-[#d4b584] hover:bg-[#e6cfa7] rounded-sm transition-colors cursor-pointer"
                  >
                    <span>{btsInvitation.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase2('closed')}
                    className="px-4 py-3 text-xs text-[#c8bfb2] hover:text-[#f5efe6] cursor-pointer"
                  >
                    Close Envelope
                  </button>
                </div>
              </div>
            )}

            {phase2 === 'closed' && (
              <p className="mt-10 text-xs text-[#8f8679] tracking-wide">
                Tap the ivory seal to open the behind-the-scenes reel
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
