import React from 'react';
import ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import { AgGridReact } from 'ag-grid-react';
import { fetchGeneExpression2025 } from '../../helpers/ApolloClient';
import DiffexByCluster from './DiffexByCluster';

jest.mock('./DiffexInfoBar', () => () => null);
jest.mock('../../helpers/ApolloClient', () => ({ fetchGeneExpression2025: jest.fn() }));
jest.mock('../../helpers/googleAnalyticsHelper', () => ({}));
jest.mock('ag-grid-community', () => ({ ModuleRegistry: { registerModules: jest.fn() } }));
jest.mock('ag-grid-react', () => ({ AgGridReact: jest.fn() }));

describe('gene search in a cluster', () => {
    const rows = [{ gene: 'FIRST' }, { gene: 'SECOND' }];
    let root;
    const gridRows = () => AgGridReact.mock.calls.slice(-1)[0][0].rowData;
    const csv = () => root.querySelector('a[download]').getAttribute('href');
    const render = dataType => ReactDOM.render(<DiffexByCluster cluster="example" dataType={dataType} />, root);
    const edit = value => {
        const input = root.querySelector('input');
        input.value = value;
        Simulate.change(input);
    };

    beforeEach(async () => {
        root = document.createElement('div');
        AgGridReact.mockReturnValue(null);
        fetchGeneExpression2025.mockResolvedValue(rows);
        await act(async () => { render('sn'); });
    });

    afterEach(() => {
        act(() => { ReactDOM.unmountComponentAtNode(root); });
    });

    it('leaves the grid and CSV alone until submit, and clears by clicking the icon', () => {
        const initialCsv = csv();
        expect(initialCsv).toContain('SECOND');
        AgGridReact.mockClear();
        act(() => { edit('f'); });
        act(() => { edit('FiR'); });
        expect(AgGridReact).not.toHaveBeenCalled();
        expect(csv()).toBe(initialCsv);
        act(() => { Simulate.submit(root.querySelector('form')); });
        expect(gridRows()).toEqual([rows[0]]);
        expect(csv()).toContain('FIRST');
        expect(csv()).not.toContain('SECOND');
        act(() => { edit(''); });
        act(() => { Simulate.click(root.querySelector('.input-group-text')); });
        expect(gridRows()).toEqual(rows);
        expect(csv()).toBe(initialCsv);
    });

    it('submits the visible blank input after a new assay finishes loading', async () => {
        let finish;
        const nextRows = [{ gene: 'FIRST' }, { gene: 'THIRD' }];
        fetchGeneExpression2025.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
        act(() => { edit('first'); });
        act(() => { render('sc'); });
        expect(root.querySelector('input')).toBeNull();
        await act(async () => { finish(nextRows); });
        expect(root.querySelector('input').value).toBe('');
        act(() => { Simulate.submit(root.querySelector('form')); });
        expect(gridRows()).toEqual(nextRows);
        expect(csv()).toContain('THIRD');
    });
});
