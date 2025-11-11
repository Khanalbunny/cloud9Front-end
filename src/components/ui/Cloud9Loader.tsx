export const Cloud9Loader = ({ className = "" }: { className?: string }) => {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className="relative">
        <div className="flex items-center gap-1 text-4xl font-bold">
          <span className="text-orange-500 animate-pulse">C</span>
          <span className="text-orange-500 animate-pulse" style={{ animationDelay: "0.1s" }}>L</span>
          <span className="text-orange-500 animate-pulse" style={{ animationDelay: "0.2s" }}>O</span>
          <span className="text-orange-500 animate-pulse" style={{ animationDelay: "0.3s" }}>U</span>
          <span className="text-orange-500 animate-pulse" style={{ animationDelay: "0.4s" }}>D</span>
          <span className="text-orange-600 mx-2 animate-pulse" style={{ animationDelay: "0.5s" }}>9</span>
        </div>
        <div className="flex justify-center gap-1 mt-2">
          <span className="w-2 h-2 bg-orange-500 rounded-full animate-bounce"></span>
          <span className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></span>
          <span className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></span>
        </div>
      </div>
    </div>
  );
};

export const Cloud9LoaderFullscreen = () => {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <Cloud9Loader />
    </div>
  );
};

export const Cloud9LoaderInline = ({ message = "Loading..." }: { message?: string }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Cloud9Loader />
      {message && <p className="mt-4 text-muted-foreground">{message}</p>}
    </div>
  );
};
