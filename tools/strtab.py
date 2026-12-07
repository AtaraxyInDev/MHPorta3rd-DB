"""Parser for mhtools string table format (.bin files decoded with decoder 1)."""
import struct, sys

class StringTableFile:
    def __init__(self, path):
        self.data = open(path, 'rb').read()
        d = self.data
        self.tables = []  # list of lists of strings
        count = struct.unpack_from('<i', d, 0)[0]
        offs = [struct.unpack_from('<i', d, 8 + 4*i)[0] for i in range(count)]
        for t in offs:
            if t == -1:
                self.tables.append(None)
                continue
            # collect offsets
            o = t
            n_offsets = 0
            while True:
                v = struct.unpack_from('<i', d, o)[0]
                o += 4
                if v == -1:
                    break
                n_offsets += 1
            # strings follow the offset table, null-terminated, sequential
            p = o
            strings = []
            for _ in range(n_offsets):
                end = d.index(b'\x00', p)
                s = d[p:end].decode('utf-8', errors='replace')
                strings.append(s)
                p = end + 1
            self.tables.append(strings)
        # global id map: id -> string
        self.ids = {}
        gid = 0
        for ti, tbl in enumerate(self.tables):
            if tbl is None: continue
            for s in tbl:
                self.ids[gid] = s
                gid += 1

    def read_string(self, off):
        d = self.data
        # string: 2-byte length? check: read null-terminated utf?
        end = d.index(b'\x00', off)
        return d[off:end].decode('utf-8', errors='replace')

if __name__ == '__main__':
    st = StringTableFile(sys.argv[1])
    print('tables:', len(st.tables), 'sizes:', [len(t) if t else 0 for t in st.tables][:10])
    print('total strings:', len(st.ids))
    for i in list(range(5)):
        print(i, repr(st.ids[i])[:80])