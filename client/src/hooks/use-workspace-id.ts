import { useParams } from "react-router-dom";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const useWorkspaceId = () => {
  const params = useParams();
  const raw = params.workspaceId;
  if (!raw || !OBJECT_ID_REGEX.test(raw)) {
    return "";
  }
  return raw;
};

export default useWorkspaceId;
