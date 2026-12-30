// Breaks the import rule on purpose. test/lint.test.mjs checks that the lint reports it.
import { Button } from '../../../rigpai/components/core/Button.jsx';

export const Page = () => <Button>Save</Button>;
