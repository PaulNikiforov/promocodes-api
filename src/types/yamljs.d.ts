declare module 'yamljs' {
  const YAML: {
    load(filePath: string): Record<string, unknown>;
    parse(yaml: string): Record<string, unknown>;
    stringify(object: unknown, inline?: number, spaces?: number): string;
  };
  export = YAML;
}
