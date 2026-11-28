import { profile } from "@/data/profile";

// Placeholder while the playable portfolio is built section by section.
export default function Home() {
  return (
    <div className="container-page py-24">
      <h1>{profile.name}</h1>
    </div>
  );
}
