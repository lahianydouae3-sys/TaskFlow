import Spinner from "./Spinner";

export default function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner className="h-7 w-7 text-indigo-600" />
    </div>
  );
}
