import { describe, expect, it } from "vitest";

import {
  freshHome,
  homeFolder,
  homeOf,
  supervisorIdOf,
} from "../lib/captain-home";

describe("a captain's home", () => {
  it("is its own folder when it has one, and a file-safe slug of its project's name otherwise", () => {
    expect(homeOf({ home: "video-editing" }, "Personal")).toBe("video-editing");
    expect(homeOf(null, "My App (v2)")).toBe("my-app-v2");
    expect(homeOf(null, "!!!")).toBe("project");
    expect(homeFolder("video-editing")).toBe("~/.bb/captains/video-editing");
  });

  it("is new for a new captain, named after it and numbered past every home taken", () => {
    expect(freshHome("Video editing", new Set(["personal"]))).toBe(
      "video-editing",
    );
    expect(freshHome("Forms", new Set(["forms", "forms-2", "forms-3"]))).toBe(
      "forms-4",
    );
  });

  it("names its crew captain on the first Crew captain line, and none when that line says none", () => {
    expect(
      supervisorIdOf("Captain: thr_main\nCrew captain: thr_crew2\n"),
    ).toBe("thr_crew2");
    expect(supervisorIdOf("Captain: thr_main\nSupervisor: `thr_old`\n")).toBe(
      "thr_old",
    );
    expect(
      supervisorIdOf(
        "Captain: thr_main\nCrew captain: none\n\n## Done\n- crew captain: thr_crew1 stood down (2026-12-04)\n",
      ),
    ).toBeNull();
    expect(supervisorIdOf("Captain: thr_main\n")).toBeNull();
  });
});
