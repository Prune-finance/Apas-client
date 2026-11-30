/** A Figma icon saved in /public/images/send-money; keeps its own dimensions. */
export function Icon({ name, ext = "svg", alt = "" }: { name: string; ext?: "svg" | "png"; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/send-money/${name}.${ext}`} alt={alt} aria-hidden={alt ? undefined : true} />;
}
