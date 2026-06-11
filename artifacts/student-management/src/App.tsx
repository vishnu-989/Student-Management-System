import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Switch, Route } from "wouter";
import { AuthProvider, useAuth } from "./lib/auth";
import { Toaster } from "sonner";
import LoginPage from "./pages/login";
import Layout from "./pages/layout";
import Dashboard from "./pages/dashboard";
import StudentsPage from "./pages/students";
import AttendancePage from "./pages/attendance";
import GradesPage from "./pages/grades";
import SubjectsPage from "./pages/subjects";
import FacultyPage from "./pages/faculty";
import StudentLayout from "./pages/student-layout";
import StudentPortal from "./pages/student-portal";
import StudentAttendancePage from "./pages/student-attendance";
import StudentGradesPage from "./pages/student-grades";
import Student360Page from "./pages/student-360";
import StudentProfilePage from "./pages/student-profile";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  if (user.role === "student") {
    return (
      <StudentLayout>
        <Switch>
          <Route path="/" component={StudentPortal} />
          <Route path="/my-portal" component={StudentPortal} />
          <Route path="/my-portal/attendance" component={StudentAttendancePage} />
          <Route path="/my-portal/grades" component={StudentGradesPage} />
          <Route path="/my-portal/profile" component={StudentProfilePage} />
          <Route component={StudentPortal} />
        </Switch>
      </StudentLayout>
    );
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/students" component={StudentsPage} />
        <Route path="/students/:id/360" component={Student360Page} />
        <Route path="/attendance" component={AttendancePage} />
        <Route path="/grades" component={GradesPage} />
        <Route path="/subjects" component={SubjectsPage} />
        <Route path="/faculty" component={FacultyPage} />
        <Route component={Dashboard} />
      </Switch>
    </Layout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRoutes />
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
