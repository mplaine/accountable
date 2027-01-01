/** A website is a link only when it starts with http:// or https://. */
export function WebsiteLink({ address }: { address: string | null }) {
  if (!address) return null;
  const text = address.replace(/^https?:\/\//i, "");
  if (text === address) return <span className="line-clamp-2">{address}</span>;
  return (
    <a href={address} target="_blank" rel="noreferrer" className="link line-clamp-2 wrap-anywhere">
      {text}
    </a>
  );
}
