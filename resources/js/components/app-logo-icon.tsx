import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            aria-hidden
            fill="currentColor"
            viewBox="255 259 1062 1062"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path
                fillRule="evenodd"
                d="M786 259 1246 524V1055L786 1321 326 1055V524ZM786 282 346 536V1044L786 1298 1226 1044V536Z"
            />
            <path d="M375 552 520 469V944L778 1093V1260L375 1027Z" />
            <path d="M642 398 786 315V558L1052 711V469L1197 552V1027L795 1260V1093L1052 944V878L642 641Z" />
        </svg>
    );
}
