import { DRIVER_DOCUMENT_LABEL, type AccountRequestDocument } from "@vola/shared";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BYTES_PER_KILOBYTE = 1024;

function formatFileSize(sizeBytes: number): string {
  return `${Math.ceil(sizeBytes / BYTES_PER_KILOBYTE).toLocaleString("es-HN")} KB`;
}

interface AccountRequestDocumentsProps {
  requestId: number;
  documents: AccountRequestDocument[];
}

export function AccountRequestDocuments({ requestId, documents }: AccountRequestDocumentsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Documentos</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-linea">
          {documents.map((document) => (
            <li key={document.id} className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <FileText className="size-5 shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold">{DRIVER_DOCUMENT_LABEL[document.kind]}</span>
                  <span className="text-sm text-muted-foreground">
                    {document.fileName} · {formatFileSize(document.sizeBytes)}
                  </span>
                </div>
              </div>
              <Button asChild variant="outline" size="sm">
                <a href={`/solicitudes/${requestId}/documentos/${document.id}`} target="_blank" rel="noreferrer">
                  Ver documento
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
