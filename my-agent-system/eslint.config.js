import tseslint from "typescript-eslint";
import foundry from "glove-foundry/eslint";

export default [...tseslint.configs.recommended, foundry];
