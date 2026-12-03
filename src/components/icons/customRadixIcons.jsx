import React from 'react';

/* 15x15 1px hairline domain icons matching @radix-ui/react-icons pixel grid. */
function makeCustom(name, children) {
  const Icon = React.forwardRef(function CustomRadixIcon(
    { size = 15, width, height, color = 'currentColor', strokeWidth: _sw, ...props },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        width={width ?? size}
        height={height ?? size}
        viewBox="0 0 15 15"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        color={color}
        {...props}
      >
        {children}
      </svg>
    );
  });
  Icon.displayName = name;
  return Icon;
}

const s = { stroke: 'currentColor', strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const CustomUsers = makeCustom('Users', (
  <>
    <circle cx="5.5" cy="4.5" r="2.2" {...s} />
    <path d="M1.5 12.5c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8" {...s} />
    <circle cx="10.5" cy="5.2" r="1.7" {...s} />
    <path d="M10.5 8.8c1.7 0 3 1.2 3 3.2" {...s} />
  </>
));

export const CustomUserPlus = makeCustom('UserPlus', (
  <>
    <circle cx="5.5" cy="4.5" r="2.2" {...s} />
    <path d="M1.5 12.5c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8" {...s} />
    <path d="M11.5 5v4M9.5 7h4" {...s} />
  </>
));

export const CustomShieldCheck = makeCustom('ShieldCheck', (
  <>
    <path d="M7.5 1.5L2.5 3.5v3.8c0 3 2.1 5.3 5 6.2 2.9-.9 5-3.2 5-6.2V3.5L7.5 1.5z" {...s} />
    <path d="M5.2 7.6l1.6 1.6 3.1-3.3" {...s} />
  </>
));

export const CustomShieldAlert = makeCustom('ShieldAlert', (
  <>
    <path d="M7.5 1.5L2.5 3.5v3.8c0 3 2.1 5.3 5 6.2 2.9-.9 5-3.2 5-6.2V3.5L7.5 1.5z" {...s} />
    <path d="M7.5 5v3" {...s} />
    <circle cx="7.5" cy="10.2" r="0.5" fill="currentColor" />
  </>
));

export const CustomShieldQuestion = makeCustom('ShieldQuestion', (
  <>
    <path d="M7.5 1.5L2.5 3.5v3.8c0 3 2.1 5.3 5 6.2 2.9-.9 5-3.2 5-6.2V3.5L7.5 1.5z" {...s} />
    <path d="M6.2 5.8a1.4 1.4 0 112.2 1.2c-.6.4-.9.7-.9 1.4" {...s} />
    <circle cx="7.5" cy="10.3" r="0.5" fill="currentColor" />
  </>
));

export const CustomWallet = makeCustom('Wallet', (
  <>
    <rect x="1.5" y="3.5" width="12" height="9" rx="1.5" {...s} />
    <path d="M2.5 3.5V2.8a1 1 0 011-1h7.5v1.7" {...s} />
    <path d="M10 7h3.5v2.5H10a1.25 1.25 0 010-2.5z" {...s} />
  </>
));

export const CustomLandmark = makeCustom('Landmark', (
  <>
    <path d="M2 5.5L7.5 2 13 5.5H2z" {...s} />
    <path d="M3.5 5.5v6M6.2 5.5v6M8.8 5.5v6M11.5 5.5v6M1.5 11.5h12M1.5 13.2h12" {...s} />
  </>
));

export const CustomCreditCard = makeCustom('CreditCard', (
  <>
    <rect x="1.5" y="3" width="12" height="9" rx="1.5" {...s} />
    <path d="M1.5 6h12M4 9.2h2.5" {...s} />
  </>
));

export const CustomCoins = makeCustom('Coins', (
  <>
    <ellipse cx="6" cy="5" rx="3.8" ry="1.8" {...s} />
    <path d="M2.2 5v4.5c0 1 1.7 1.8 3.8 1.8s3.8-.8 3.8-1.8V5" {...s} />
    <path d="M9.8 6.8c1.7.2 3 .9 3 1.7v3c0 1-1.5 1.7-3.4 1.7-1.1 0-2.1-.3-2.7-.7" {...s} />
  </>
));

export const CustomReceipt = makeCustom('Receipt', (
  <>
    <path d="M3 1.8h9v11.4l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1V1.8z" {...s} />
    <path d="M5 5h5M5 7.5h5M5 10h3" {...s} />
  </>
));

export const CustomGift = makeCustom('Gift', (
  <>
    <rect x="2" y="5.5" width="11" height="2.5" rx="0.5" {...s} />
    <path d="M3 8v5h9V8M7.5 5.5V13" {...s} />
    <path d="M7.5 5.5H5.2a1.4 1.4 0 110-2.8c1.5 0 2.3 2.8 2.3 2.8zm0 0h2.3a1.4 1.4 0 100-2.8c-1.5 0-2.3 2.8-2.3 2.8z" {...s} />
  </>
));

export const CustomDatabase = makeCustom('Database', (
  <>
    <ellipse cx="7.5" cy="3.5" rx="5" ry="1.8" {...s} />
    <path d="M2.5 3.5v8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8v-8" {...s} />
    <path d="M2.5 7.5c0 1 2.2 1.8 5 1.8s5-.8 5-1.8" {...s} />
  </>
));

export const CustomPaperclip = makeCustom('Paperclip', (
  <path d="M11.5 6.8l-4.6 4.6a2.6 2.6 0 01-3.7-3.7l5-5a1.7 1.7 0 012.4 2.4L5.8 9.9a.9.9 0 01-1.3-1.3l4.2-4.2" {...s} />
));

export const CustomMapPin = makeCustom('MapPin', (
  <>
    <path d="M7.5 13.5s4.5-3.6 4.5-7a4.5 4.5 0 10-9 0c0 3.4 4.5 7 4.5 7z" {...s} />
    <circle cx="7.5" cy="6.5" r="1.5" {...s} />
  </>
));

export const CustomCompass = makeCustom('Compass', (
  <>
    <circle cx="7.5" cy="7.5" r="5.8" {...s} />
    <polygon points="9.8,5.2 8.4,8.4 5.2,9.8 6.6,6.6" {...s} />
  </>
));

export const CustomBriefcase = makeCustom('Briefcase', (
  <>
    <rect x="1.8" y="4.5" width="11.4" height="8" rx="1.2" {...s} />
    <path d="M5.2 4.5V3.2a1 1 0 011-1h2.6a1 1 0 011 1v1.3M1.8 7.8h11.4" {...s} />
  </>
));

export const CustomBuilding = makeCustom('Building', (
  <>
    <rect x="3" y="1.8" width="9" height="11.4" rx="0.8" {...s} />
    <path d="M5.5 4.5h1M8.5 4.5h1M5.5 7h1M8.5 7h1M5.5 9.5h1M8.5 9.5h1M6.3 13.2v-1.8h2.4v1.8" {...s} />
  </>
));

export const CustomFlask = makeCustom('Flask', (
  <>
    <path d="M5.5 2h4M6.2 2v3.6L3 11.4a1.2 1.2 0 001.1 1.8h6.8a1.2 1.2 0 001.1-1.8L8.8 5.6V2" {...s} />
    <path d="M4.5 9.5h6" {...s} />
  </>
));

export const CustomKey = makeCustom('Key', (
  <>
    <circle cx="4.8" cy="7.5" r="2.5" {...s} />
    <path d="M7.3 7.5h6M11.3 7.5v2M13.3 7.5v1.5" {...s} />
  </>
));

export const CustomTag = makeCustom('Tag', (
  <>
    <path d="M2 2.5h4.8l6 6a1 1 0 010 1.4l-2.9 2.9a1 1 0 01-1.4 0l-6-6V2.5z" {...s} />
    <circle cx="4.8" cy="5.2" r="0.7" fill="currentColor" />
  </>
));

export const CustomPrinter = makeCustom('Printer', (
  <>
    <path d="M4 5V2h7v3" {...s} />
    <rect x="2" y="5" width="11" height="5.5" rx="1" {...s} />
    <rect x="4" y="8.5" width="7" height="4.5" {...s} />
  </>
));

export const CustomTrophy = makeCustom('Trophy', (
  <>
    <path d="M4.5 2.5h6v4a3 3 0 01-6 0v-4z" {...s} />
    <path d="M4.5 3.8H2.5v1.5a2 2 0 002 2M10.5 3.8h2v1.5a2 2 0 01-2 2M7.5 9.5V12M5 12.5h5" {...s} />
  </>
));

export const CustomSprout = makeCustom('Sprout', (
  <>
    <path d="M7.5 13V6.5" {...s} />
    <path d="M7.5 8.5c-2.8 0-4.5-1.5-4.5-4 2.5 0 4.5 1.3 4.5 4z" {...s} />
    <path d="M7.5 6.8c2.6 0 4.5-1.3 4.5-3.8-2.4 0-4.5 1.2-4.5 3.8z" {...s} />
  </>
));

export const CustomDollarCircle = makeCustom('DollarCircle', (
  <>
    <circle cx="7.5" cy="7.5" r="5.8" {...s} />
    <path d="M7.5 4v7M9 5.5c0-.7-.7-1.1-1.5-1.1s-1.5.4-1.5 1.1.6 1 1.5 1.2c.9.2 1.5.5 1.5 1.2s-.7 1.2-1.5 1.2S6 8.7 6 8" {...s} />
  </>
));

export const CustomMegaphone = makeCustom('Megaphone', (
  <>
    <path d="M2.5 6v3h2.2l6.8 3V3L4.7 6H2.5z" {...s} />
    <path d="M4.5 9l1 3.2" {...s} />
  </>
));

export const CustomWrench = makeCustom('Wrench', (
  <path d="M11.2 2.2a3.2 3.2 0 00-3.9 4.3L2.5 11.3a1.2 1.2 0 001.7 1.7l4.8-4.8a3.2 3.2 0 004.3-3.9L11.5 6l-1.5-1.5 1.2-2.3z" {...s} />
));
