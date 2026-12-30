import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { contenidoBlueprint } from '../../lab-src/src/curriculum/blueprint';
it('escribe formal/blueprint/src/content.tex', () => { writeFileSync('../formal/blueprint/src/content.tex', contenidoBlueprint()); });
