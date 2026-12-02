interface QReatingLogoProps {
  className?: string;
}

export function QReatingLogo({ className = 'h-9 w-9' }: QReatingLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="12 22 336 316"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M20.75 32.5 L305.75 32.5 L305.75 109.5 L235.25 180.0 L305.75 250.5 L305.75 327.5 L20.75 327.5 Z M54.75 293.5 L271.75 293.5 L271.75 265.0 L186.75 180.0 L271.75 95.0 L271.75 66.5 L54.75 66.5 Z"
        fill="#FE3501"
      />
      <path
        fillRule="evenodd"
        d="M68.75 80.5 H114.75 V126.5 H68.75 Z M74.25 86.0 V121.0 H109.25 V86.0 Z"
        fill="#FE3501"
      />
      <rect x="80.75" y="92.5" width="22" height="22" fill="#FE3501" />
      <rect x="68.75" y="248.5" width="32" height="31" fill="#FE3501" />
      <rect x="109.75" y="224.5" width="18" height="17" fill="#FE3501" />
      <rect x="154.75" y="256.5" width="23" height="22" fill="#FE3501" />
      <rect x="195.75" y="230.5" width="23" height="23" fill="#FE3501" />
      <rect x="228.75" y="260.5" width="17" height="18" fill="#FE3501" />
      <path
        d="M306.25 147.0 L339.25 180.0 L306.25 213.0 L273.25 180.0 Z"
        fill="#201F22"
      />
    </svg>
  );
}
