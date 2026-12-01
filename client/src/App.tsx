import AppRoutes from "./routes";
import { ThemeProvider } from "./context/theme-provider";

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="sprintforge-theme">
      <AppRoutes />
    </ThemeProvider>
  );
}

export default App;
