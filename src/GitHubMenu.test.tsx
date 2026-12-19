// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GitHubMenu } from "./App";

afterEach(cleanup);
function setup() {
  const user = userEvent.setup();
  const onGuide = vi.fn();
  render(<GitHubMenu language="en" onGuide={onGuide} />);
  const trigger = screen.getByRole("button", { name: "GitHub" });
  return { user, trigger, onGuide };
}
test("opens the repository, fork and download options; Escape restores focus", async () => {
  const { user, trigger } = setup();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  await user.click(trigger);
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  const repo = screen.getByRole("link", { name: "View repository" });
  const url = "https://github.com/whylelouch/react-cicd-learning-project";
  expect(repo).toHaveAttribute("href", url);
  expect(screen.getByRole("link", { name: /Fork/ })).toHaveAttribute(
    "href",
    url + "/fork",
  );
  const download = screen.getByRole("link", { name: /Download/ });
  expect(download).toHaveAttribute("download");
  expect(download).toHaveAttribute("href", "./ci-cd-learning-project.zip");
  await user.tab();
  expect(repo).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
  expect(repo).not.toBeVisible();
});
test("closes on outside clicks and delegates the setup guide", async () => {
  const { user, trigger, onGuide } = setup();
  await user.click(trigger);
  await user.click(document.body);
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(onGuide).not.toHaveBeenCalled();
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: "Setup guide" }));
  expect(onGuide).toHaveBeenCalledTimes(1);
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});
