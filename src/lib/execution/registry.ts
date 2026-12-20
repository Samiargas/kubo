import cPack from "../../../content/packs/c.pack.json";
import cppPack from "../../../content/packs/cpp.pack.json";
import csharpPack from "../../../content/packs/csharp.pack.json";
import goPack from "../../../content/packs/go.pack.json";
import htmlCssPack from "../../../content/packs/html_css.pack.json";
import javaPack from "../../../content/packs/java.pack.json";
import javascriptPack from "../../../content/packs/javascript.pack.json";
import kotlinPack from "../../../content/packs/kotlin.pack.json";
import logicFoundationsPack from "../../../content/packs/logic_foundations.pack.json";
import phpPack from "../../../content/packs/php.pack.json";
import pythonPack from "../../../content/packs/python.pack.json";
import rubyPack from "../../../content/packs/ruby.pack.json";
import rustPack from "../../../content/packs/rust.pack.json";
import sqlPack from "../../../content/packs/sql.pack.json";
import swiftPack from "../../../content/packs/swift.pack.json";

import type { LanguagePack } from "@/lib/contracts";
import {
  type LanguagePackManifest,
  type LanguagePackManifestInput,
  LanguagePackManifestSchema,
  type LanguagePackStatus,
  toContractLanguagePack,
} from "./pack-schema";

const BUILTIN_RAW_PACKS: readonly unknown[] = [
  javascriptPack,
  htmlCssPack,
  logicFoundationsPack,
  pythonPack,
  sqlPack,
  rustPack,
  goPack,
  cPack,
  cppPack,
  javaPack,
  csharpPack,
  kotlinPack,
  swiftPack,
  phpPack,
  rubyPack,
];

export class LanguagePackRegistry {
  private readonly packsByLanguageId = new Map<string, LanguagePackManifest>();
  private readonly packsById = new Map<string, LanguagePackManifest>();

  constructor(initialPacks: readonly unknown[] = BUILTIN_RAW_PACKS) {
    for (const rawPack of initialPacks) {
      this.register(rawPack);
    }
  }

  /**
   * Validates and registers a declarative language pack manifest.
   * Rejects any pack that violates schema limits (including memory_mb > 256
   * for non-heavy toolchains or network !== "disabled").
   */
  register(rawPack: LanguagePackManifestInput | unknown): LanguagePackManifest {
    const validated = LanguagePackManifestSchema.parse(rawPack);
    this.packsByLanguageId.set(validated.language_id, validated);
    this.packsById.set(validated.id, validated);
    return validated;
  }

  getByLanguageId(languageId: string): LanguagePackManifest | undefined {
    return this.packsByLanguageId.get(languageId);
  }

  getById(id: string): LanguagePackManifest | undefined {
    return this.packsById.get(id);
  }

  has(languageId: string): boolean {
    return this.packsByLanguageId.has(languageId);
  }

  listAll(): LanguagePackManifest[] {
    return Array.from(this.packsByLanguageId.values());
  }

  listByStatus(status: LanguagePackStatus): LanguagePackManifest[] {
    return this.listAll().filter((pack) => pack.status === status);
  }

  listContractPacks(): LanguagePack[] {
    return this.listAll().map(toContractLanguagePack);
  }
}

let defaultRegistry: LanguagePackRegistry | null = null;

export function createLanguagePackRegistry(
  initialPacks?: readonly unknown[],
): LanguagePackRegistry {
  return new LanguagePackRegistry(initialPacks);
}

export function getDefaultLanguagePackRegistry(): LanguagePackRegistry {
  if (!defaultRegistry) {
    defaultRegistry = new LanguagePackRegistry();
  }
  return defaultRegistry;
}
