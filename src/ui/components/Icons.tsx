import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const BASE_PROPS: IconProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
  'aria-hidden': true,
};

export function IconVolumeOn(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5.5a9.5 9.5 0 0 1 0 13" />
    </svg>
  );
}

export function IconVolumeOff(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  );
}

export function IconHelp(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function IconReset(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <line x1="5" y1="5" x2="5" y2="19" />
      <polyline points="19 6 10 12 19 18 19 6" />
    </svg>
  );
}

export function IconStepBack(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function IconPlay(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polygon points="7 4 20 12 7 20 7 4" fill="currentColor" />
    </svg>
  );
}

export function IconPause(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <rect x="6" y="4" width="4" height="16" fill="currentColor" />
      <rect x="14" y="4" width="4" height="16" fill="currentColor" />
    </svg>
  );
}

export function IconStepForward(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M8 6V4h8v2" />
      <path d="M6 6l1 14h10l1-14" />
    </svg>
  );
}

export function IconUndo(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="9 14 4 9 9 4" />
      <path d="M4 9h10a6 6 0 1 1 0 12h-3" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function IconAlertCircle(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export function IconCircle(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <circle cx="12" cy="12" r="8" />
    </svg>
  );
}

export function IconRedo(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="15 14 20 9 15 4" />
      <path d="M20 9H10a6 6 0 1 0 0 12h3" />
    </svg>
  );
}

export function IconMove(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polygon points="4 4 11 20 13.5 13.5 20 11 4 4" />
    </svg>
  );
}

export function IconNodeAdd(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <circle cx="10" cy="12" r="6" />
      <line x1="19" y1="5" x2="19" y2="11" />
      <line x1="16" y1="8" x2="22" y2="8" />
    </svg>
  );
}

export function IconEdgeAdd(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <line x1="4" y1="18" x2="18" y2="6" />
      <polyline points="12 6 18 6 18 12" />
    </svg>
  );
}

export function IconFit(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <polyline points="4 9 4 4 9 4" />
      <polyline points="20 9 20 4 15 4" />
      <polyline points="4 15 4 20 9 20" />
      <polyline points="20 15 20 20 15 20" />
    </svg>
  );
}

export function IconLayout(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <rect x="3" y="4" width="6" height="6" />
      <rect x="15" y="4" width="6" height="6" />
      <rect x="9" y="14" width="6" height="6" />
      <line x1="6" y1="10" x2="10" y2="14" />
      <line x1="18" y1="10" x2="14" y2="14" />
    </svg>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <rect x="9" y="9" width="11" height="11" />
      <path d="M5 15H4V4h11v1" />
    </svg>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M12 4v11" />
      <polyline points="7 11 12 16 17 11" />
      <line x1="4" y1="20" x2="20" y2="20" />
    </svg>
  );
}

export function IconZoomIn(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.2" y2="16.2" />
      <line x1="11" y1="8" x2="11" y2="14" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  );
}

export function IconZoomOut(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.2" y2="16.2" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  );
}

export function IconExternalLink(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M14 5h5v5" />
      <line x1="10" y1="14" x2="19" y2="5" />
      <path d="M19 13v6H5V5h6" />
    </svg>
  );
}

export function IconUpload(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M12 16V5" />
      <polyline points="7 10 12 5 17 10" />
      <line x1="4" y1="20" x2="20" y2="20" />
    </svg>
  );
}
