import React, { useEffect, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { ChevronDownIcon } from '@radix-ui/react-icons';
import type { DataTablePageEvent } from 'primereact/datatable';
import './ArtworksTable.css';


interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

export const ArtworksTable: React.FC = () => {
  const rowsPerPage = 12;

  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [selectedRowsMap, setSelectedRowsMap] = useState<{ [id: number]: Artwork }>({});
  const [selectedRows, setSelectedRows] = useState<Artwork[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  const [showInput, setShowInput] = useState(false);
  const [selectCount, setSelectCount] = useState<number>(0);
  const [bulkSelectionQueue, setBulkSelectionQueue] = useState<number>(0);

  const fetchData = async (pageNumber = 1) => {
    setLoading(true);
    const res = await fetch(`https://api.artic.edu/api/v1/artworks?page=${pageNumber}&limit=${rowsPerPage}`);
    const data = await res.json();
    const currentPageData: Artwork[] = data.data;

    setArtworks(currentPageData);
    setTotalRecords(data.pagination.total);

    // Re-apply persisted selections
    const reselected = currentPageData.filter(item => selectedRowsMap[item.id]);
    setSelectedRows(reselected);

    setLoading(false);
  };

  useEffect(() => {
    fetchData(page + 1);
  }, [page]);

  useEffect(() => {
    // handle multi-page selection (bulk select > 12)
    if (bulkSelectionQueue > 0) {
      const needed = bulkSelectionQueue - Object.keys(selectedRowsMap).length;

      if (needed > 0) {
        const nextPage = page + 1;
        fetch(`https://api.artic.edu/api/v1/artworks?page=${nextPage + 1}&limit=${rowsPerPage}`)
          .then(res => res.json())
          .then(data => {
            const moreArtworks: Artwork[] = data.data;
            const stillNeeded = bulkSelectionQueue - Object.keys(selectedRowsMap).length;
            const additional = moreArtworks.slice(0, stillNeeded);

            const updatedMap = { ...selectedRowsMap };
            additional.forEach(row => {
              updatedMap[row.id] = row;
            });

            setSelectedRowsMap(updatedMap);
            setSelectedRows(Object.values(updatedMap));
            setBulkSelectionQueue(0); // done
          });
      }
    }
  }, [bulkSelectionQueue]);

  const onPageChange = (e: DataTablePageEvent) => {
    setPage(e.page ?? 0);
  };

  const handleSelectionChange = (e: any) => {
    const updatedMap = { ...selectedRowsMap };
    e.originalEvent.stopPropagation();

    e.value.forEach((row: Artwork) => {
      updatedMap[row.id] = row;
    });

    // Remove deselected
    artworks.forEach((row) => {
      if (!e.value.find((r: Artwork) => r.id === row.id)) {
        delete updatedMap[row.id];
      }
    });

    setSelectedRowsMap(updatedMap);
    setSelectedRows(Object.values(updatedMap));
  };

  const handleSelectInput = () => {
    const updatedMap: { [id: number]: Artwork } = {};
    const count = selectCount;

    // Clear previous bulk selection and re-apply new
    const allRows = [...Object.values(selectedRowsMap)];

    // filter manually selected from previous interactions
    const manuallySelected: Artwork[] = allRows.filter(row =>
      artworks.every(a => a.id !== row.id)
    );

    const combined = [...manuallySelected];

    // add from current page
    const fromCurrent = artworks.slice(0, Math.min(count, artworks.length));
    fromCurrent.forEach(row => {
      updatedMap[row.id] = row;
    });

    // If not enough rows on current page, queue fetching next page
    if (count > fromCurrent.length) {
      setBulkSelectionQueue(count);
    }

    // Merge with manual selections
    manuallySelected.forEach(row => {
      updatedMap[row.id] = row;
    });

    setSelectedRowsMap(updatedMap);
    setSelectedRows(Object.values(updatedMap));
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <Button icon={<ChevronDownIcon />} onClick={() => setShowInput(!showInput)} />

        {showInput && (
          <div>
            <input
              type="number"
              min="1"
              placeholder="Select rows..."
              value={selectCount || ''}
              onChange={(e) => setSelectCount(Number(e.target.value))}
              style={{ width: '120px', marginRight: '0.5rem' }}
            />
            <Button label="Select" onClick={handleSelectInput} />
          </div>
        )}
      </div>

      <DataTable
        value={artworks}
        paginator
        rows={rowsPerPage}
        totalRecords={totalRecords}
        lazy
        loading={loading}
        first={page * rowsPerPage}
        onPage={onPageChange}
        selection={selectedRows}
        onSelectionChange={handleSelectionChange}
        selectionMode="checkbox"
        dataKey="id"
        tableStyle={{ minWidth: '50rem' }}
      >
        <Column selectionMode="multiple" headerStyle={{ width: '3em' }} />
        <Column field="title" header="Title" />
        <Column field="place_of_origin" header="Place of Origin" />
        <Column field="artist_display" header="Artist" />
        <Column field="inscriptions" header="Inscriptions" />
        <Column field="date_start" header="Start Year" />
        <Column field="date_end" header="End Year" />
      </DataTable>

      <div style={{ marginTop: '1rem' }}>
        <h4>Selected Artworks</h4>
        <ul>
          {Object.values(selectedRowsMap).map((item: Artwork) => (
            <li key={item.id}>{item.title}</li>
          ))}
        </ul>
        <Button label="Submit" onClick={() => alert(JSON.stringify(Object.values(selectedRowsMap), null, 2))} />
      </div>
    </div>
  );
};
