'use client';

import React from 'react';

export interface SvgPathClickEvent {
  pathId: string;
  groupId: 'target-robot' | 'distractor-girl' | 'distractor-dog';
}

interface SvgColoringIllustrationProps {
  pathColors: Record<string, string>;
  onPathClick: (pathId: string, groupId: 'target-robot' | 'distractor-girl' | 'distractor-dog') => void;
  disabled?: boolean;
}

export function SvgColoringIllustration({
  pathColors,
  onPathClick,
  disabled = false
}: SvgColoringIllustrationProps) {
  const getFill = (id: string) => pathColors[id] || '#ffffff';
  const isColored = (id: string) => {
    const color = pathColors[id];
    return Boolean(color && color.toLowerCase() !== '#ffffff' && color.toLowerCase() !== 'white' && color !== 'transparent');
  };

  const renderClickable = (
    id: string,
    groupId: 'target-robot' | 'distractor-girl' | 'distractor-dog',
    element: React.ReactElement<React.SVGProps<SVGElement>>
  ) => {
    const fill = getFill(id);
    const colored = isColored(id);

    return React.cloneElement(element, {
      id,
      fill,
      'data-colored': colored ? 'true' : 'false',
      'data-group': groupId,
      onClick: (e: React.MouseEvent<SVGElement>) => {
        e.stopPropagation();
        if (!disabled) {
          onPathClick(id, groupId);
        }
      },
      className: `transition-all duration-150 ${
        disabled
          ? 'cursor-default'
          : 'cursor-pointer hover:filter hover:drop-shadow-[0_0_4px_rgba(99,102,241,0.6)] hover:stroke-indigo-600'
      } ${element.props.className || ''}`,
      stroke: element.props.stroke || '#1E1B4B',
      strokeWidth: element.props.strokeWidth || '2.5',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    } as React.SVGProps<SVGElement> & Record<string, unknown>);
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[#E2E8F0] bg-[#FAFBFD] shadow-sm select-none p-2 md:p-4">
      <svg
        viewBox="0 0 920 620"
        className="w-full h-auto block select-none"
        style={{ touchAction: 'manipulation' }}
      >
        <defs>
          <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#F1F5F9" strokeWidth="1" />
          </pattern>
          <filter id="subtle-shadow" x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.06" />
          </filter>
        </defs>

        {/* Background Grid & Floor */}
        <rect width="920" height="620" fill="url(#grid-pattern)" />
        
        {/* Soft Background Clouds / Lab backdrop */}
        <g opacity="0.4" pointerEvents="none">
          <ellipse cx="160" cy="90" rx="60" ry="25" fill="#E0E7FF" />
          <ellipse cx="200" cy="80" rx="45" ry="20" fill="#E0E7FF" />
          <ellipse cx="460" cy="70" rx="70" ry="28" fill="#E0E7FF" />
          <ellipse cx="510" cy="60" rx="55" ry="22" fill="#E0E7FF" />
          <ellipse cx="780" cy="95" rx="65" ry="26" fill="#E0E7FF" />
          {/* Sparkles / AI Stars */}
          <path d="M 460 120 Q 460 135 445 135 Q 460 135 460 150 Q 460 135 475 135 Q 460 135 460 120 Z" fill="#FCD34D" />
          <path d="M 820 160 Q 820 172 810 172 Q 820 172 820 184 Q 820 172 830 172 Q 820 172 820 160 Z" fill="#FCD34D" />
          <path d="M 120 150 Q 120 162 110 162 Q 120 162 120 174 Q 120 162 130 162 Q 120 162 120 150 Z" fill="#FCD34D" />
        </g>

        {/* Ground line */}
        <path
          d="M 40 560 L 880 560"
          stroke="#CBD5E1"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="8 8"
          pointerEvents="none"
        />

        {/* =================================================================== */}
        {/* 1. DISTRACTOR: GIRL (#distractor-girl)                             */}
        {/* =================================================================== */}
        <g id="distractor-girl" filter="url(#subtle-shadow)">
          {/* Ground Shadow */}
          <ellipse cx="200" cy="560" rx="70" ry="12" fill="#E2E8F0" pointerEvents="none" />

          {/* Girl Left Leg & Shoe */}
          {renderClickable('girl-leg-l', 'distractor-girl', (
            <rect x="175" y="465" width="16" height="60" rx="8" />
          ))}
          {renderClickable('girl-shoe-l', 'distractor-girl', (
            <path d="M 165 520 C 165 515, 195 515, 195 525 C 195 538, 155 538, 165 520 Z" />
          ))}

          {/* Girl Right Leg & Shoe */}
          {renderClickable('girl-leg-r', 'distractor-girl', (
            <rect x="210" y="465" width="16" height="60" rx="8" />
          ))}
          {renderClickable('girl-shoe-r', 'distractor-girl', (
            <path d="M 205 520 C 205 515, 235 515, 235 525 C 235 538, 195 538, 205 520 Z" />
          ))}

          {/* Girl Skirt */}
          {renderClickable('girl-skirt', 'distractor-girl', (
            <path d="M 160 405 L 240 405 L 255 470 L 145 470 Z" />
          ))}

          {/* Girl Left Arm & Hand */}
          {renderClickable('girl-arm-l', 'distractor-girl', (
            <path d="M 160 325 Q 125 365 140 415" strokeWidth="16" fill="none" />
          ))}
          {renderClickable('girl-hand-l', 'distractor-girl', (
            <circle cx="140" cy="420" r="12" />
          ))}

          {/* Girl Shirt / Torso */}
          {renderClickable('girl-shirt', 'distractor-girl', (
            <path d="M 162 315 L 238 315 L 245 410 L 155 410 Z" />
          ))}
          {renderClickable('girl-collar', 'distractor-girl', (
            <path d="M 180 315 Q 200 335 220 315 Z" />
          ))}

          {/* Girl Right Arm & Hand pointing towards Robot */}
          {renderClickable('girl-arm-r', 'distractor-girl', (
            <path d="M 238 325 Q 275 345 285 320" strokeWidth="16" fill="none" />
          ))}
          {renderClickable('girl-hand-r', 'distractor-girl', (
            <circle cx="290" cy="318" r="12" />
          ))}

          {/* Girl Neck */}
          {renderClickable('girl-neck', 'distractor-girl', (
            <rect x="190" y="295" width="20" height="25" rx="6" />
          ))}

          {/* Girl Hair Back / Pigtails */}
          {renderClickable('girl-hair-pigtail-l', 'distractor-girl', (
            <path d="M 145 230 C 105 210, 105 280, 140 270 Z" />
          ))}
          {renderClickable('girl-hair-pigtail-r', 'distractor-girl', (
            <path d="M 255 230 C 295 210, 295 280, 260 270 Z" />
          ))}

          {/* Girl Face / Head */}
          {renderClickable('girl-face', 'distractor-girl', (
            <circle cx="200" cy="245" r="50" />
          ))}

          {/* Girl Hair Front / Bangs */}
          {renderClickable('girl-hair-bangs', 'distractor-girl', (
            <path d="M 152 230 Q 200 180 248 230 Q 225 240 200 230 Q 175 240 152 230 Z" />
          ))}

          {/* Girl Eyes, Smile, Cheeks */}
          <g pointerEvents="none">
            <circle cx="185" cy="245" r="5" fill="#1E1B4B" />
            <circle cx="215" cy="245" r="5" fill="#1E1B4B" />
            <path d="M 192 265 Q 200 275 208 265" stroke="#1E1B4B" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="176" cy="256" rx="6" ry="3" fill="#FDA4AF" opacity="0.8" />
            <ellipse cx="224" cy="256" rx="6" ry="3" fill="#FDA4AF" opacity="0.8" />
          </g>

          {/* Semantic Label Badge */}
          <g transform="translate(145, 575)" pointerEvents="none">
            <rect width="110" height="24" rx="12" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
            <text x="55" y="16" textAnchor="middle" fill="#475569" fontSize="12" fontWeight="bold">
              Girl (Child)
            </text>
          </g>
        </g>

        {/* =================================================================== */}
        {/* 2. TARGET: AI ROBOT (#target-robot)                               */}
        {/* =================================================================== */}
        <g id="target-robot" filter="url(#subtle-shadow)">
          {/* Ground Shadow */}
          <ellipse cx="480" cy="560" rx="90" ry="14" fill="#E2E8F0" pointerEvents="none" />

          {/* Robot Tread / Foot Platform Base */}
          {renderClickable('robot-foot-l', 'target-robot', (
            <rect x="420" y="525" width="45" height="25" rx="10" />
          ))}
          {renderClickable('robot-foot-r', 'target-robot', (
            <rect x="495" y="525" width="45" height="25" rx="10" />
          ))}

          {/* Robot Left & Right Legs / Struts */}
          {renderClickable('robot-leg-l', 'target-robot', (
            <rect x="430" y="460" width="25" height="70" rx="6" />
          ))}
          {renderClickable('robot-leg-r', 'target-robot', (
            <rect x="505" y="460" width="25" height="70" rx="6" />
          ))}

          {/* Robot Pelvis / Waist Chassis */}
          {renderClickable('robot-waist', 'target-robot', (
            <path d="M 410 440 L 550 440 L 535 470 L 425 470 Z" />
          ))}

          {/* Robot Left Arm & Shoulder */}
          {renderClickable('robot-shoulder-l', 'target-robot', (
            <circle cx="380" cy="330" r="18" />
          ))}
          {renderClickable('robot-arm-l', 'target-robot', (
            <rect x="365" y="345" width="26" height="65" rx="8" />
          ))}
          {renderClickable('robot-claw-l', 'target-robot', (
            <path d="M 360 415 C 345 425, 345 450, 375 445 L 380 430 L 385 445 C 415 450, 415 425, 400 415 Z" />
          ))}

          {/* Robot Right Arm & Shoulder */}
          {renderClickable('robot-shoulder-r', 'target-robot', (
            <circle cx="580" cy="330" r="18" />
          ))}
          {renderClickable('robot-arm-r', 'target-robot', (
            <rect x="569" y="345" width="26" height="65" rx="8" />
          ))}
          {renderClickable('robot-claw-r', 'target-robot', (
            <path d="M 560 415 C 545 425, 545 450, 575 445 L 580 430 L 585 445 C 615 450, 615 425, 600 415 Z" />
          ))}

          {/* Robot Main Torso / Chassis */}
          {renderClickable('robot-chest', 'target-robot', (
            <rect x="395" y="295" width="170" height="150" rx="24" />
          ))}

          {/* Robot Chest Screen / Interactive Dashboard */}
          {renderClickable('robot-chest-screen', 'target-robot', (
            <rect x="420" y="315" width="120" height="65" rx="14" />
          ))}

          {/* Robot Power Core Symbol */}
          {renderClickable('robot-core', 'target-robot', (
            <path d="M 480 328 L 492 348 L 472 348 Z M 480 365 L 468 345 L 488 345 Z" />
          ))}

          {/* Robot Control Buttons */}
          {renderClickable('robot-btn-1', 'target-robot', (
            <circle cx="435" cy="405" r="12" />
          ))}
          {renderClickable('robot-btn-2', 'target-robot', (
            <circle cx="480" cy="405" r="12" />
          ))}
          {renderClickable('robot-btn-3', 'target-robot', (
            <circle cx="525" cy="405" r="12" />
          ))}

          {/* Robot Neck Connection */}
          {renderClickable('robot-neck', 'target-robot', (
            <rect x="460" y="270" width="40" height="30" rx="8" />
          ))}

          {/* Robot Antenna Stem & Glowing Bulb */}
          {renderClickable('robot-antenna-stem', 'target-robot', (
            <rect x="474" y="110" width="12" height="40" rx="4" />
          ))}
          {renderClickable('robot-antenna-bulb', 'target-robot', (
            <circle cx="480" cy="100" r="20" />
          ))}

          {/* Robot Audio Bolts / Ears */}
          {renderClickable('robot-ear-l', 'target-robot', (
            <path d="M 390 190 L 370 200 L 370 220 L 390 230 Z" />
          ))}
          {renderClickable('robot-ear-r', 'target-robot', (
            <path d="M 570 190 L 590 200 L 590 220 L 570 230 Z" />
          ))}

          {/* Robot Head Frame */}
          {renderClickable('robot-head', 'target-robot', (
            <rect x="390" y="145" width="180" height="130" rx="30" />
          ))}

          {/* Robot Visor / Digital Face Screen */}
          {renderClickable('robot-visor', 'target-robot', (
            <rect x="410" y="165" width="140" height="85" rx="20" />
          ))}

          {/* Robot Digital Eyes */}
          {renderClickable('robot-eye-left', 'target-robot', (
            <circle cx="445" cy="205" r="18" />
          ))}
          {renderClickable('robot-eye-right', 'target-robot', (
            <circle cx="515" cy="205" r="18" />
          ))}

          {/* Robot Smile Wave */}
          <path
            d="M 460 232 Q 480 242 500 232"
            stroke="#1E1B4B"
            strokeWidth="3.5"
            fill="none"
            strokeLinecap="round"
            pointerEvents="none"
          />

          {/* Target Highlight Badge */}
          <g transform="translate(415, 575)" pointerEvents="none">
            <rect width="130" height="24" rx="12" fill="#EEF2FF" stroke="#6366F1" strokeWidth="1.5" />
            <text x="65" y="16" textAnchor="middle" fill="#4F46E5" fontSize="12" fontWeight="bold">
              AI Robot (Target)
            </text>
          </g>
        </g>

        {/* =================================================================== */}
        {/* 3. DISTRACTOR: DOG / PUPPY (#distractor-dog)                      */}
        {/* =================================================================== */}
        <g id="distractor-dog" filter="url(#subtle-shadow)">
          {/* Ground Shadow */}
          <ellipse cx="740" cy="560" rx="75" ry="12" fill="#E2E8F0" pointerEvents="none" />

          {/* Dog Wagging Tail */}
          {renderClickable('dog-tail', 'distractor-dog', (
            <path d="M 800 450 C 850 420, 860 370, 830 360 C 820 390, 790 420, 780 440 Z" />
          ))}

          {/* Dog Back Legs */}
          {renderClickable('dog-leg-bl', 'distractor-dog', (
            <ellipse cx="785" cy="510" rx="22" ry="32" />
          ))}
          {renderClickable('dog-leg-br', 'distractor-dog', (
            <rect x="770" y="525" width="28" height="25" rx="10" />
          ))}

          {/* Dog Body */}
          {renderClickable('dog-body', 'distractor-dog', (
            <ellipse cx="735" cy="465" rx="55" ry="48" />
          ))}

          {/* Dog Front Left Leg & Paw */}
          {renderClickable('dog-paw-fl', 'distractor-dog', (
            <rect x="690" y="490" width="22" height="60" rx="10" />
          ))}

          {/* Dog Front Right Leg & Paw */}
          {renderClickable('dog-paw-fr', 'distractor-dog', (
            <rect x="730" y="490" width="22" height="60" rx="10" />
          ))}

          {/* Dog Collar & Tag */}
          {renderClickable('dog-collar', 'distractor-dog', (
            <path d="M 680 405 L 755 405 L 750 420 L 685 420 Z" />
          ))}
          {renderClickable('dog-collar-tag', 'distractor-dog', (
            <circle cx="718" cy="430" r="10" />
          ))}

          {/* Dog Floppy Left Ear */}
          {renderClickable('dog-ear-l', 'distractor-dog', (
            <path d="M 670 310 C 630 320, 635 390, 675 365 Z" />
          ))}

          {/* Dog Floppy Right Ear */}
          {renderClickable('dog-ear-r', 'distractor-dog', (
            <path d="M 760 310 C 800 320, 795 390, 755 365 Z" />
          ))}

          {/* Dog Head */}
          {renderClickable('dog-head', 'distractor-dog', (
            <circle cx="715" cy="340" r="46" />
          ))}

          {/* Dog Snout / Muzzle */}
          {renderClickable('dog-snout', 'distractor-dog', (
            <ellipse cx="715" cy="360" rx="26" ry="18" />
          ))}

          {/* Dog Nose */}
          {renderClickable('dog-nose', 'distractor-dog', (
            <path d="M 705 352 L 725 352 L 715 362 Z" />
          ))}

          {/* Dog Tongue */}
          {renderClickable('dog-tongue', 'distractor-dog', (
            <path d="M 710 368 C 710 382, 720 382, 720 368 Z" />
          ))}

          {/* Dog Eyes */}
          <g pointerEvents="none">
            <circle cx="700" cy="335" r="5" fill="#1E1B4B" />
            <circle cx="730" cy="335" r="5" fill="#1E1B4B" />
            <circle cx="698" cy="333" r="1.5" fill="#FFFFFF" />
            <circle cx="728" cy="333" r="1.5" fill="#FFFFFF" />
          </g>

          {/* Semantic Label Badge */}
          <g transform="translate(680, 575)" pointerEvents="none">
            <rect width="110" height="24" rx="12" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
            <text x="55" y="16" textAnchor="middle" fill="#475569" fontSize="12" fontWeight="bold">
              Puppy (Dog)
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
