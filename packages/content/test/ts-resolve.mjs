// Lets node --test run the TypeScript sources as the bundler does: an extensionless relative
// import resolves to its .ts file.
import { registerHooks } from "node:module";
registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx);
    } catch (e) {
      if (spec.startsWith(".") && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, ctx);
      throw e;
    }
  },
});
