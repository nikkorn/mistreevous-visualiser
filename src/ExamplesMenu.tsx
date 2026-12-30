import * as React from 'react';

import ExpandMore from '@mui/icons-material/ExpandMore';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider/Divider';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';

import { Example, ExampleCategory, Examples } from './Examples';

export type ExamplesMenuProps = {
    onExampleSelected(example: Example): void;
};

/** The categories to show in the menu, in order. */
const CATEGORIES: { category: ExampleCategory, title: string | null }[] = [
    { category: "advanced", title: null },
    { category: "leaf", title: "Leaves" },
    { category: "composite", title: "Composites" },
    { category: "decorator", title: "Decorators" },
    { category: "misc", title: "Misc" }
];

export const ExamplesMenu: React.FunctionComponent<ExamplesMenuProps> = ({ onExampleSelected }) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const open = Boolean(anchorEl);
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => setAnchorEl(event.currentTarget);
    const handleClose = () => setAnchorEl(null);

    const onExampleClick = (example: Example) => {
        setAnchorEl(null);
        onExampleSelected(example);
    };

    return (
        <div className="examples-menu">
            <Button
                size="small"
                color="inherit"
                endIcon={<ExpandMore fontSize="small" />}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={handleClick}>
                Examples
            </Button>
            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                PaperProps={{ style: { maxHeight: "70vh" } }}>
                {CATEGORIES.flatMap(({ category, title }, categoryIndex) => {
                    const examples = Examples.filter((example) => example.category === category);

                    // Menu children must be direct elements (not fragments) for keyboard navigation to work.
                    return [
                        ...(categoryIndex > 0 ? [<Divider key={`${category}-divider`} />] : []),
                        ...(title ? [<ListSubheader key={`${category}-title`} disableSticky style={{ lineHeight: "28px", background: "transparent" }}>{title}</ListSubheader>] : []),
                        ...examples.map((example) => (
                            <MenuItem key={example.name} dense onClick={() => onExampleClick(example)}>{example.caption}</MenuItem>
                        ))
                    ];
                })}
            </Menu>
        </div>
    );
}
