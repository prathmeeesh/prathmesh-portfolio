import CodeToExperiencePreview from "./code-to-experience/page";

// The homepage is the "From Code to Experience" journey. Title, description and Open Graph come from the root
// layout ("Prathmesh Pawar | Software Developer"), so the site keeps its existing search identity.
// The previous homepage is preserved at /legacy-home (noindex).
export const metadata = {
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export default function Page() {
  return <CodeToExperiencePreview />;
}
