import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import useAuth from "../hooks/useAuth";

jest.mock("../hooks/useAuth", () => ({
  __esModule: true,
  default: jest.fn()
}));

const renderWithAuth = (authValue) => {
  useAuth.mockReturnValue(authValue);

  return render(
    <MemoryRouter>
      <ProtectedRoute>
        <div>Private content</div>
      </ProtectedRoute>
    </MemoryRouter>
  );
};

describe("ProtectedRoute", () => {
  test("renders children for authenticated user", () => {
    renderWithAuth({ isAuthenticated: true });
    expect(screen.getByText("Private content")).toBeInTheDocument();
  });

  test("redirects unauthenticated user", () => {
    renderWithAuth({ isAuthenticated: false });
    expect(screen.queryByText("Private content")).not.toBeInTheDocument();
  });
});
