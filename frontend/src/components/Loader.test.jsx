import { render, screen } from "@testing-library/react";

import Loader from "./Loader";

describe("Loader", () => {
  test("renders default loading text", () => {
    render(<Loader />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  test("renders custom loading text", () => {
    render(<Loader text="Please wait" />);
    expect(screen.getByText("Please wait")).toBeInTheDocument();
  });
});
