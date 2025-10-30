import crypto from 'crypto';

// Calculate deterministic seed based on project details
const projectName = "CryptoJournal";
const network = "sepolia";
const yearMonth = "202510";
const contractName = "CryptoJournal.sol";
const seedString = `${projectName}${network}${yearMonth}${contractName}`;
const seed = crypto.createHash('sha256').update(seedString).digest('hex');

// Seed-based selection (using first 8 characters for consistent selection)
const seedNum = parseInt(seed.substring(0, 8), 16);
const designSystem = 'Glassmorphism'; // E group selection from seed
const colorScheme = 4; // E group (Purple/Deep Purple/Indigo)

export const designTokens = {
  system: designSystem,
  seed: seed,
  
  colors: {
    light: {
      primary: '#A855F7',         // Purple-500
      secondary: '#7C3AED',       // Deep Purple-600  
      accent: '#6366F1',          // Indigo-500
      background: '#FFFFFF',      // Pure white
      surface: '#F8FAFC',         // Slate-50
      surfaceElevated: '#F1F5F9',  // Slate-100
      glass: 'rgba(255,255,255,0.1)', // White glass effect
      glassBorder: 'rgba(255,255,255,0.2)',
      text: {
        primary: '#0F172A',       // Slate-900
        secondary: '#64748B',     // Slate-500
        tertiary: '#94A3B8',      // Slate-400
        inverse: '#FFFFFF',       // White
        onPrimary: '#FFFFFF',     // White on primary
      },
      success: '#10B981',         // Emerald-500
      warning: '#F59E0B',         // Amber-500
      error: '#EF4444',           // Red-500
      info: '#3B82F6',            // Blue-500
    },
    dark: {
      primary: '#C084FC',         // Purple-400 (lighter for dark mode)
      secondary: '#8B5CF6',       // Deep Purple-500
      accent: '#818CF8',          // Indigo-400
      background: '#0F0A1A',      // Deep purple-black
      surface: '#1E1B31',         // Dark purple surface
      surfaceElevated: '#2D2A45', // Elevated surface
      glass: 'rgba(168,85,247,0.1)', // Purple glass effect
      glassBorder: 'rgba(168,85,247,0.2)',
      text: {
        primary: '#F8FAFC',       // Slate-50
        secondary: '#94A3B8',     // Slate-400
        tertiary: '#64748B',      // Slate-500
        inverse: '#0F172A',       // Dark
        onPrimary: '#FFFFFF',     // White on primary
      },
      success: '#34D399',         // Emerald-400
      warning: '#FBBF24',         // Amber-400
      error: '#F87171',           // Red-400
      info: '#60A5FA',            // Blue-400
    },
  },
  
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'Consolas', 'monospace'],
    },
    scale: 1.25, // Major third scale
    sizes: {
      tiny: '0.75rem',    // 12px - labels
      small: '0.875rem',  // 14px - captions
      base: '1rem',       // 16px - body
      large: '1.25rem',   // 20px - body large
      xl: '1.563rem',     // 25px - h3
      '2xl': '1.953rem',  // 31px - h2
      '3xl': '2.441rem',  // 39px - h1
      display: '3.052rem', // 49px - display
    },
    weights: {
      light: 300,
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeights: {
      tight: 1.1,
      normal: 1.5,
      relaxed: 1.625,
    },
  },
  
  spacing: {
    unit: 4, // Base 4px unit
    scale: {
      xs: '0.25rem',    // 4px
      sm: '0.5rem',     // 8px
      md: '1rem',       // 16px
      lg: '1.5rem',     // 24px
      xl: '2rem',       // 32px
      '2xl': '3rem',    // 48px
      '3xl': '4rem',    // 64px
      '4xl': '6rem',    // 96px
    },
  },
  
  borderRadius: {
    none: '0',
    sm: '0.25rem',    // 4px
    md: '0.5rem',     // 8px - standard for cards
    lg: '0.75rem',    // 12px
    xl: '1rem',       // 16px
    '2xl': '1.5rem',  // 24px
    full: '9999px',   // pills/circles
  },
  
  shadows: {
    none: 'none',
    sm: '0 1px 2px rgba(0,0,0,0.05)',
    md: '0 4px 6px rgba(0,0,0,0.1)', // Standard for cards
    lg: '0 10px 15px rgba(0,0,0,0.15)',
    xl: '0 20px 25px rgba(0,0,0,0.2)',
    glass: '0 8px 32px rgba(168,85,247,0.1)', // Purple glow for glass
    'glass-dark': '0 8px 32px rgba(168,85,247,0.3)',
  },
  
  borders: {
    width: {
      none: '0',
      thin: '0.5px',    // Hairline
      normal: '1px',    // Standard
      thick: '2px',     // Emphasis
    },
  },
  
  backdropBlur: {
    none: 'none',
    sm: 'blur(4px)',
    md: 'blur(8px)',   // Standard for glass morphism
    lg: 'blur(16px)',
    xl: 'blur(24px)',
  },
  
  transitions: {
    duration: {
      fast: '100ms',     // Micro interactions
      normal: '200ms',   // Standard transitions
      slow: '300ms',     // Page transitions
    },
    easing: {
      ease: 'ease',
      'ease-in': 'ease-in',
      'ease-out': 'ease-out',
      'ease-in-out': 'ease-in-out',
      'bounce': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    },
  },
  
  layout: {
    mode: 'sidebar', // Left sidebar navigation
    sidebar: {
      width: '16rem',   // 256px
      collapsedWidth: '4rem', // 64px for mobile
    },
    container: {
      maxWidth: '1200px',
      padding: '1rem',
    },
    header: {
      height: '4rem',   // 64px
    },
  },
  
  density: {
    compact: {
      padding: {
        sm: '0.25rem 0.5rem',  // 4px 8px
        md: '0.5rem 1rem',     // 8px 16px
        lg: '0.75rem 1.5rem',  // 12px 24px
      },
      gap: '0.5rem',           // 8px
      iconSize: '1rem',        // 16px
    },
    comfortable: {
      padding: {
        sm: '0.5rem 1rem',     // 8px 16px
        md: '1rem 1.5rem',     // 16px 24px
        lg: '1.25rem 2rem',    // 20px 32px
      },
      gap: '1rem',             // 16px
      iconSize: '1.25rem',     // 20px
    },
  },
  
  // Glassmorphism specific tokens
  glass: {
    background: 'backdrop-blur-md bg-white/10',
    backgroundDark: 'backdrop-blur-md bg-purple-500/10',
    border: 'border border-white/20',
    borderDark: 'border border-purple-400/20',
    shadow: 'shadow-lg shadow-purple-500/10',
    hover: 'hover:bg-white/20 hover:shadow-xl',
    hoverDark: 'hover:bg-purple-500/20 hover:shadow-xl',
  },
  
  // Animation presets
  animations: {
    fadeIn: 'animate-fade-in',
    slideUp: 'animate-slide-up', 
    pulse: 'animate-pulse',
    bounce: 'animate-bounce',
    spin: 'animate-spin',
  },
  
  // Breakpoints for responsive design
  breakpoints: {
    mobile: '0px',       // < 768px
    tablet: '768px',     // 768px - 1024px  
    desktop: '1024px',   // > 1024px
  },
  
  // Z-index scale
  zIndex: {
    hide: -1,
    auto: 'auto',
    base: 0,
    docked: 10,
    dropdown: 1000,
    sticky: 1100,
    banner: 1200,
    overlay: 1300,
    modal: 1400,
    popover: 1500,
    skipLink: 1600,
    toast: 1700,
    tooltip: 1800,
  },
} as const;

// Export type for TypeScript support
export type DesignTokens = typeof designTokens;
