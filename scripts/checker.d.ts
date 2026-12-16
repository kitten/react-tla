export interface CheckerCommand {
  executable: string;
  args: string[];
}

export interface CheckModuleResult {
  status: number | null;
  output: string;
}

export function checkerCommand(
  tla: string,
  config: string,
  workers: number,
  libraries?: readonly string[],
  override?: string,
): CheckerCommand;

export function checkModule(
  tla: string,
  config: string,
  cwd: string,
  workers?: number,
  libraries?: readonly string[],
): CheckModuleResult;

export function checkModuleAsync(
  tla: string,
  config: string,
  cwd: string,
  workers?: number,
  libraries?: readonly string[],
): Promise<CheckModuleResult>;
