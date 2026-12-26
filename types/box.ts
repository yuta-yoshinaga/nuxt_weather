export type BoxContent = string | null | { type: 'link', href: string } | { type: 'image', src: string, alt: string, width: number, height: number }
