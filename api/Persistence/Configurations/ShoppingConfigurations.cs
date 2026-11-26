using DiyStore.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DiyStore.Api.Persistence.Configurations;

public class FavoriteConfiguration : IEntityTypeConfiguration<Favorite>
{
    public void Configure(EntityTypeBuilder<Favorite> b)
    {
        b.HasKey(x => new { x.UserId, x.ProductId });

        b.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Product)
            .WithMany()
            .HasForeignKey(x => x.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class BonusCodeConfiguration : IEntityTypeConfiguration<BonusCode>
{
    public void Configure(EntityTypeBuilder<BonusCode> b)
    {
        b.Property(x => x.Code).HasMaxLength(40);
        b.Property(x => x.MinOrderValue).HasColumnType("decimal(18,2)");
        b.Property(x => x.ExpiresAt).HasColumnType("date");
        b.HasIndex(x => x.Code).IsUnique();
    }
}

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> b)
    {
        b.Property(x => x.Status).HasMaxLength(30);
        b.Property(x => x.FullName).HasMaxLength(150);
        b.Property(x => x.Address).HasMaxLength(500);
        b.Property(x => x.Phone).HasMaxLength(30);
        b.Property(x => x.PaymentMethod).HasMaxLength(30);
        b.Property(x => x.CardBrand).HasMaxLength(30);
        b.Property(x => x.CardLast4).HasMaxLength(4);
        b.Property(x => x.BonusCode).HasMaxLength(40);
        b.Property(x => x.Subtotal).HasColumnType("decimal(18,2)");
        b.Property(x => x.Discount).HasColumnType("decimal(18,2)");
        b.Property(x => x.ShippingCost).HasColumnType("decimal(18,2)");
        b.Property(x => x.Total).HasColumnType("decimal(18,2)");
        b.HasIndex(x => new { x.UserId, x.CreatedAt });

        // Comenzile unui utilizator sters nu se pierd accidental: stergerea e blocata cat timp are comenzi
        b.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> b)
    {
        b.Property(x => x.ProductName).HasMaxLength(200);
        b.Property(x => x.ProductSlug).HasMaxLength(250);
        b.Property(x => x.PriceAtPurchase).HasColumnType("decimal(18,2)");

        b.HasOne(x => x.Order)
            .WithMany(o => o.Items)
            .HasForeignKey(x => x.OrderId)
            .OnDelete(DeleteBehavior.Cascade);

        // La stergerea produsului, linia ramane in istoric (ProductId devine null)
        b.HasOne(x => x.Product)
            .WithMany()
            .HasForeignKey(x => x.ProductId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
