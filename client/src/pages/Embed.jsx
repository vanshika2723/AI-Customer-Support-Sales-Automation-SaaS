
import { useEffect, useState } from "react";
import { MessageCircle, X, LoaderCircle, AlertCircle } from "lucide-react";
import ChatWidget from "../components/ChatWidget";

const Embed = () => {
  const [workspaceId, setWorkspaceId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("workspaceId");

    if (!id) {
      setError("Workspace ID is missing.");
      return;
    }

    setWorkspaceId(id);
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-5">
        <div className="text-center">
          <AlertCircle className="mx-auto mb-3 text-red-500" size={32} />
          <p className="text-sm text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!workspaceId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <LoaderCircle className="animate-spin text-violet-600" size={28} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent">
      <ChatWidget workspaceId={workspaceId} />
    </div>
  );
};

export default Embed;
